const apiUrl = import.meta.env.VITE_API_URL;

if (!apiUrl) {
    throw new Error("VITE_API_URL is not set. Copy .env.example to .env and set it.");
}

export const env = {
    /** Backend base URL without a trailing slash. */
    apiUrl: apiUrl.replace(/\/+$/, ""),
} as const;
