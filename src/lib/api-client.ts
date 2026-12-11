import axios, { type InternalAxiosRequestConfig } from "axios";
import { env } from "@/config/env";
import { sessionStore } from "@/lib/session";

/** Pre-configured HTTP client for the API: adds the access token and renews it when it expires. */
export const api = axios.create({
    baseURL: env.apiUrl,
    timeout: 30_000,
});

/** Endpoints where a 401 means "wrong credentials", never "token expired". */
const CREDENTIAL_ENDPOINTS = ["/auth/login", "/auth/register", "/auth/refresh"];
const REFRESH_LOCK = "invoice-builder:token-refresh";

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.request.use((config) => {
    const token = sessionStore.get()?.accessToken;
    if (token && !config.headers.has("Authorization")) {
        config.headers.set("Authorization", `Bearer ${token}`);
    }
    return config;
});

api.interceptors.response.use(undefined, async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
        throw error;
    }

    const config = error.config as RetriableConfig;
    if (config._retried || CREDENTIAL_ENDPOINTS.some((path) => config.url?.startsWith(path))) {
        throw error;
    }

    const usedToken = String(config.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const token = await getFreshAccessToken(usedToken);
    // No token: the session is over and has been cleared; the app redirects to the login page.
    if (!token) throw error;

    config._retried = true;
    config.headers.set("Authorization", `Bearer ${token}`);
    return api.request(config);
});

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Returns a valid access token to replace `staleToken`, renewing it at most once at a time:
 * concurrent 401s share one request in this tab, and a Web Lock serialises tabs. This matters
 * because refresh tokens are single-use (rotated) - two parallel refreshes would sign the user out.
 *
 * Resolves to `null` when the session cannot be renewed (it is then cleared).
 */
export function getFreshAccessToken(staleToken?: string): Promise<string | null> {
    refreshInFlight ??= withCrossTabLock(() => refresh(staleToken)).finally(() => {
        refreshInFlight = null;
    });
    return refreshInFlight;
}

async function refresh(staleToken?: string): Promise<string | null> {
    // Another tab may have renewed the tokens while this one waited for the lock.
    const session = sessionStore.reload();
    if (!session) return null;
    if (staleToken && session.accessToken !== staleToken) return session.accessToken;

    try {
        const { data } = await axios.post<{ access_token: string; refresh_token: string }>(
            `${env.apiUrl}/auth/refresh`,
            { refresh_token: session.refreshToken },
            { timeout: 15_000 },
        );
        sessionStore.setTokens(data.access_token, data.refresh_token);
        return data.access_token;
    } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        if (status === 400 || status === 401 || status === 403) {
            // Refresh token expired, revoked or already used: the user must sign in again.
            sessionStore.clear();
            return null;
        }
        // Network errors, rate limiting, 5xx: keep the session so a later request can retry.
        throw error;
    }
}

function withCrossTabLock<T>(task: () => Promise<T>): Promise<T> {
    if (typeof navigator === "undefined" || !navigator.locks) return task();
    // The lock is held until the task's promise settles; request() resolves with its result.
    return navigator.locks.request(REFRESH_LOCK, task) as Promise<unknown> as Promise<T>;
}
