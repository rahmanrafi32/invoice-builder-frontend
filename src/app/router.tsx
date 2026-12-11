import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { PageLoader } from "@/components/common/PageLoader";
import { ProtectedRoute, PublicOnlyRoute } from "./routes/guards";
import { RouteErrorPage } from "./routes/RouteErrorPage";

/**
 * Loads a route's component on demand. Unlike React.lazy, the router fetches the chunks of
 * all matched routes (layout + page) in parallel and keeps the current page on screen
 * until they are ready. A failed chunk load ends up in RouteErrorPage.
 */
const lazyRoute =
    (load: () => Promise<{ default: React.ComponentType }>): RouteObject["lazy"] =>
    async () => ({ Component: (await load()).default });

export const routes: RouteObject[] = [
    {
        errorElement: <RouteErrorPage />,
        HydrateFallback: PageLoader, // shown while the first route's chunks load
        children: [
            {
                element: <PublicOnlyRoute />,
                children: [
                    {
                        path: "/login",
                        lazy: lazyRoute(() => import("@/features/auth/pages/LoginPage")),
                    },
                    {
                        path: "/register",
                        lazy: lazyRoute(() => import("@/features/auth/pages/RegisterPage")),
                    },
                ],
            },
            {
                element: <ProtectedRoute />,
                children: [
                    {
                        // The navbar and its menus/dialogs are not needed on the public pages.
                        lazy: lazyRoute(() => import("./layouts/AppLayout")),
                        children: [
                            {
                                index: true,
                                lazy: lazyRoute(
                                    () => import("@/features/invoices/pages/DashboardPage"),
                                ),
                            },
                            { path: "/dashboard", element: <Navigate to="/" replace /> },
                            {
                                path: "/clients",
                                lazy: lazyRoute(
                                    () => import("@/features/clients/pages/ClientsPage"),
                                ),
                            },
                            {
                                path: "/profile",
                                lazy: lazyRoute(
                                    () => import("@/features/profile/pages/ProfilePage"),
                                ),
                            },
                        ],
                    },
                ],
            },
            { path: "*", lazy: lazyRoute(() => import("./routes/NotFoundPage")) },
        ],
    },
];

export const router = createBrowserRouter(routes);
