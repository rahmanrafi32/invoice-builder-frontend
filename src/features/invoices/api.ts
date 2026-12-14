import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
    type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { IDEMPOTENCY_HEADER } from "@/lib/idempotency";
import type { Invoice, Paginated } from "@/types/api";
import { invoiceKeys, type InvoiceListParams } from "./query-keys";

export { invoiceKeys, type InvoiceListParams };

export interface CreateInvoiceInput {
    clientId: string;
    /** `YYYY-MM` */
    month: string;
    amount: number;
}

/** Creating an invoice renders and uploads its PDF (with server-side retries): allow time. */
const CREATE_TIMEOUT_MS = 120_000;

function fetchInvoices(params: InvoiceListParams, signal?: AbortSignal) {
    return api
        .get<Paginated<Invoice>>("/invoices", {
            params: {
                ...params,
                clientId: params.clientId || undefined,
                month: params.month || undefined,
            },
            signal,
        })
        .then((r) => r.data);
}

export function useInvoices(params: InvoiceListParams) {
    return useQuery({
        queryKey: invoiceKeys.list(params),
        queryFn: ({ signal }) => fetchInvoices(params, signal),
        placeholderData: keepPreviousData,
    });
}

export function fetchInvoice(queryClient: QueryClient, id: string): Promise<Invoice> {
    return queryClient.fetchQuery({
        queryKey: invoiceKeys.detail(id),
        queryFn: ({ signal }) =>
            api.get<Invoice>(`/invoices/${id}`, { signal }).then((r) => r.data),
        staleTime: 0,
    });
}

export function useCreateInvoice() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            input,
            idempotencyKey,
        }: {
            input: CreateInvoiceInput;
            idempotencyKey: string;
        }) =>
            api
                .post<Invoice>("/invoices", input, {
                    headers: { [IDEMPOTENCY_HEADER]: idempotencyKey },
                    timeout: CREATE_TIMEOUT_MS,
                })
                .then((r) => r.data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceKeys.all }),
    });
}

/** Marking paid may upload a payment advice (with server-side retries): allow time. */
const MARK_PAID_TIMEOUT_MS = 120_000;

export interface MarkPaidInput {
    id: string;
    /** Payment date, `YYYY-MM-DD`. */
    paidAt: string;
    paymentAdvice?: File;
}

/** Marks an invoice as paid on the given date, with an optional payment advice file. */
export function useMarkPaid() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, paidAt, paymentAdvice }: MarkPaidInput) => {
            const body = new FormData();
            body.append("paidAt", paidAt);
            if (paymentAdvice) body.append("paymentAdvice", paymentAdvice);
            return api
                .post<Invoice>(`/invoices/${id}/payment`, body, { timeout: MARK_PAID_TIMEOUT_MS })
                .then((r) => r.data);
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceKeys.all }),
    });
}

/** Clears the payment date and deletes the payment advice. */
export function useMarkUnpaid() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) =>
            api.delete<Invoice>(`/invoices/${id}/payment`).then((r) => r.data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceKeys.all }),
    });
}

export function useDeleteInvoice() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.delete(`/invoices/${id}`).then(() => undefined),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceKeys.all }),
    });
}
