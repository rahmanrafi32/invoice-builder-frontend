import { Navigate, Outlet, useLocation, type Location } from "react-router-dom";
import { useAuth } from "@/features/auth/use-auth";

export interface RedirectState {
    from?: Location;
}

/** Only for signed-in users; others go to the login page and come back afterwards. */
export function ProtectedRoute() {
    const { isAuthenticated } = useAuth();
    const location = useLocation();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location } satisfies RedirectState} />;
    }
    return <Outlet />;
}

/** Login and registration: signed-in users are sent on to the app. */
export function PublicOnlyRoute() {
    const { isAuthenticated } = useAuth();
    const location = useLocation();

    if (isAuthenticated) {
        const from = (location.state as RedirectState | null)?.from;
        return <Navigate to={from ? `${from.pathname}${from.search}` : "/"} replace />;
    }
    return <Outlet />;
}
