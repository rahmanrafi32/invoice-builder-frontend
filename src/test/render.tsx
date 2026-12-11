import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { createQueryClient } from "@/lib/query-client";
import { sessionStore } from "@/lib/session";
import { authResponse } from "./fixtures";

export function signIn(): void {
    const response = authResponse();
    sessionStore.set({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
    });
}

export function createTestQueryClient(): QueryClient {
    const client = createQueryClient();
    client.setDefaultOptions({
        queries: { ...client.getDefaultOptions().queries, retry: false, staleTime: Infinity },
    });
    return client;
}

/** Renders `routes` (or a single element at "/") with the app's providers and a memory router. */
export function renderApp(
    routes: RouteObject[] | ReactElement,
    { initialPath = "/", queryClient = createTestQueryClient() } = {},
) {
    const router = createMemoryRouter(
        Array.isArray(routes) ? routes : [{ path: "*", element: routes }],
        { initialEntries: [initialPath] },
    );
    const user = userEvent.setup();
    const result = render(
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <RouterProvider router={router} />
                <Toaster />
            </AuthProvider>
        </QueryClientProvider>,
    );
    return { ...result, user, router, queryClient };
}
