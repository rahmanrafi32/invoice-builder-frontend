import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useSyncExternalStore,
    type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sessionStore } from "@/lib/session";
import type { AuthResponse, User } from "@/types/api";
import { authApi } from "./api";
import { AuthContext, type AuthContextValue } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
    const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get);
    const queryClient = useQueryClient();
    const user = session?.user ?? null;

    const signingOut = useRef(false);
    const previousUserId = useRef(user?.id);

    // Whenever the signed-in user changes (sign-out, expired session, another account, another
    // tab), drop all cached data so nothing from the previous session can be shown.
    useEffect(() => {
        const previous = previousUserId.current;
        previousUserId.current = user?.id;
        if (previous === user?.id) return;

        queryClient.clear();
        if (previous && !user && !signingOut.current) {
            toast.info("You have been signed out. Please sign in again.");
        }
        signingOut.current = false;
    }, [user, queryClient]);

    const startSession = useCallback((response: AuthResponse): User => {
        sessionStore.set({
            accessToken: response.access_token,
            refreshToken: response.refresh_token,
            user: response.user,
        });
        return response.user;
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            isAuthenticated: user !== null,
            login: async (input) => startSession(await authApi.login(input)),
            register: async (input) => startSession(await authApi.register(input)),
            logout: async () => {
                signingOut.current = true;
                try {
                    await authApi.logout(); // revokes the refresh token server-side
                } catch {
                    // Signing out locally must work even when the API is unreachable.
                } finally {
                    sessionStore.clear();
                }
            },
            setUser: (next) => sessionStore.setUser(next),
        }),
        [user, startSession],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
