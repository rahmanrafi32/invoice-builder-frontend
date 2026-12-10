import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, getHttpStatus, isClientError } from "@/lib/errors";

interface AppMeta extends Record<string, unknown> {
    /** Set when the component shows the error itself (no global toast). */
    skipErrorToast?: boolean;
}

declare module "@tanstack/react-query" {
    interface Register {
        queryMeta: AppMeta;
        mutationMeta: AppMeta;
    }
}

function shouldToast(error: unknown, meta: AppMeta | undefined): boolean {
    // A 401 that survived the token refresh means the session ended; the auth provider says so.
    return !meta?.skipErrorToast && getHttpStatus(error) !== 401;
}

export function createQueryClient(): QueryClient {
    return new QueryClient({
        queryCache: new QueryCache({
            onError: (error, query) => {
                // First loads show an inline error state; only failed background refreshes toast.
                if (query.state.data !== undefined && shouldToast(error, query.meta)) {
                    toast.error(getErrorMessage(error));
                }
            },
        }),
        mutationCache: new MutationCache({
            onError: (error, _variables, _context, mutation) => {
                if (shouldToast(error, mutation.meta)) toast.error(getErrorMessage(error));
            },
        }),
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                retry: (failureCount, error) => !isClientError(error) && failureCount < 2,
            },
            mutations: {
                retry: false,
            },
        },
    });
}
