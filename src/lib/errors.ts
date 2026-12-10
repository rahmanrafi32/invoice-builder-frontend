import axios from "axios";
import type { ApiErrorBody } from "@/types/api";

/** A user-facing message for any error thrown by the API client (or elsewhere). */
export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
    if (axios.isAxiosError(error)) {
        if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
            return "The request timed out. Please try again.";
        }
        if (!error.response) {
            return "Cannot reach the server. Check your connection and try again.";
        }
        if (error.response.status === 429) {
            return "Too many requests. Please wait a moment and try again.";
        }

        const message = (error.response.data as Partial<ApiErrorBody> | undefined)?.message;
        if (Array.isArray(message) && message.length > 0) return capitalize(message.join(". "));
        if (typeof message === "string" && message) return capitalize(message);
        return fallback;
    }

    return error instanceof Error && error.message ? error.message : fallback;
}

export function getHttpStatus(error: unknown): number | undefined {
    return axios.isAxiosError(error) ? error.response?.status : undefined;
}

/** 4xx errors are caused by the request itself: retrying it would fail the same way. */
export function isClientError(error: unknown): boolean {
    const status = getHttpStatus(error);
    return status !== undefined && status >= 400 && status < 500;
}

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}
