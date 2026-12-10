import { useMemo, useRef } from "react";
import { createIdempotencyKey } from "@/lib/idempotency";

/**
 * Idempotency keys for a form: submitting the same payload again (retry after a timeout, double
 * click) reuses the key, so the server creates the record only once. A changed payload is a new
 * request and gets a new key. Call `reset()` after a successful submit.
 */
export function useIdempotencyKey() {
    const current = useRef<{ fingerprint: string; key: string } | null>(null);

    return useMemo(
        () => ({
            forPayload(payload: unknown): string {
                const fingerprint = JSON.stringify(payload);
                if (current.current?.fingerprint !== fingerprint) {
                    current.current = { fingerprint, key: createIdempotencyKey() };
                }
                return current.current.key;
            },
            reset(): void {
                current.current = null;
            },
        }),
        [],
    );
}
