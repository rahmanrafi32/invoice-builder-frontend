import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { IDEMPOTENCY_HEADER } from "@/lib/idempotency";
import type { Client, Paginated } from "@/types/api";
import { invoiceKeys } from "@/features/invoices/query-keys";
import type { ClientInput } from "./schemas";

export interface ClientListParams {
    page: number;
    limit: number;
    search?: string;
}

/** Largest page the API serves. */
const MAX_PAGE_SIZE = 100;

export const clientKeys = {
    all: ["clients"] as const,
    lists: () => [...clientKeys.all, "list"] as const,
    list: (params: ClientListParams) => [...clientKeys.lists(), params] as const,
    options: () => [...clientKeys.all, "options"] as const,
};

function fetchClientPage(params: ClientListParams, signal?: AbortSignal) {
    return api
        .get<Paginated<Client>>("/clients", {
            params: { ...params, search: params.search || undefined },
            signal,
        })
        .then((r) => r.data);
}

export function useClients(params: ClientListParams) {
    return useQuery({
        queryKey: clientKeys.list(params),
        queryFn: ({ signal }) => fetchClientPage(params, signal),
        placeholderData: keepPreviousData,
    });
}

/** Every client of the user, for pickers (the list endpoint is paginated). */
export function useClientOptions() {
    return useQuery({
        queryKey: clientKeys.options(),
        queryFn: async ({ signal }) => {
            const first = await fetchClientPage({ page: 1, limit: MAX_PAGE_SIZE }, signal);
            const rest = await Promise.all(
                Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
                    fetchClientPage({ page: i + 2, limit: MAX_PAGE_SIZE }, signal),
                ),
            );
            return [first, ...rest]
                .flatMap((page) => page.data)
                .sort((a, b) => a.name.localeCompare(b.name));
        },
        staleTime: 5 * 60_000,
    });
}

export function useCreateClient() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ input, idempotencyKey }: { input: ClientInput; idempotencyKey: string }) =>
            api
                .post<Client>("/clients", input, {
                    headers: { [IDEMPOTENCY_HEADER]: idempotencyKey },
                })
                .then((r) => r.data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: clientKeys.all }),
    });
}

export function useUpdateClient() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: ClientInput }) =>
            api.put<Client>(`/clients/${id}`, input).then((r) => r.data),
        onSuccess: () =>
            Promise.all([
                queryClient.invalidateQueries({ queryKey: clientKeys.all }),
                // Invoices show the client's name.
                queryClient.invalidateQueries({ queryKey: invoiceKeys.all }),
            ]),
    });
}

export function useDeleteClient() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.delete(`/clients/${id}`).then(() => undefined),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: clientKeys.all }),
    });
}
