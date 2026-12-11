import type { User } from "@/types/api";

/**
 * The signed-in session, persisted in localStorage so it survives reloads and is shared by
 * every tab. Exposed as an external store (`subscribe` + `get`) for `useSyncExternalStore`.
 *
 * The keys are the ones earlier versions used, so existing sessions stay valid.
 */
const KEYS = { accessToken: "token", refreshToken: "refresh_token", user: "user" } as const;

export interface Session {
    accessToken: string;
    refreshToken: string;
    user: User;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let current: Session | null = read();

function read(): Session | null {
    const accessToken = localStorage.getItem(KEYS.accessToken);
    const refreshToken = localStorage.getItem(KEYS.refreshToken);
    const user = localStorage.getItem(KEYS.user);
    if (!accessToken || !refreshToken || !user) return null;

    try {
        return { accessToken, refreshToken, user: JSON.parse(user) as User };
    } catch {
        return null;
    }
}

function sync(): void {
    const next = read();
    const changed =
        next?.accessToken !== current?.accessToken ||
        next?.refreshToken !== current?.refreshToken ||
        JSON.stringify(next?.user) !== JSON.stringify(current?.user);
    if (!changed) return;

    current = next;
    listeners.forEach((listener) => listener());
}

export const sessionStore = {
    get(): Session | null {
        return current;
    },

    subscribe(listener: Listener): () => void {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },

    /** Re-reads storage, e.g. after waiting for another tab that may have changed it. */
    reload(): Session | null {
        sync();
        return current;
    },

    set(session: Session): void {
        localStorage.setItem(KEYS.accessToken, session.accessToken);
        localStorage.setItem(KEYS.refreshToken, session.refreshToken);
        localStorage.setItem(KEYS.user, JSON.stringify(session.user));
        sync();
    },

    setTokens(accessToken: string, refreshToken: string): void {
        localStorage.setItem(KEYS.accessToken, accessToken);
        localStorage.setItem(KEYS.refreshToken, refreshToken);
        sync();
    },

    setUser(user: User): void {
        localStorage.setItem(KEYS.user, JSON.stringify(user));
        sync();
    },

    clear(): void {
        Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
        sync();
    },
};

// Another tab signed in, signed out or refreshed the tokens.
window.addEventListener("storage", (event) => {
    if (event.key === null || (Object.values(KEYS) as string[]).includes(event.key)) sync();
});
