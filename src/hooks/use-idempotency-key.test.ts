import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useIdempotencyKey } from "./use-idempotency-key";

describe("useIdempotencyKey", () => {
    it("reuses the key for the same payload and changes it for a new one", () => {
        const { result } = renderHook(() => useIdempotencyKey());
        const first = result.current.forPayload({ amount: 10 });

        expect(first).toMatch(/^[0-9a-f-]{36}$/);
        expect(result.current.forPayload({ amount: 10 })).toBe(first);
        expect(result.current.forPayload({ amount: 11 })).not.toBe(first);
    });

    it("starts over after reset", () => {
        const { result } = renderHook(() => useIdempotencyKey());
        const first = result.current.forPayload({ amount: 10 });
        result.current.reset();
        expect(result.current.forPayload({ amount: 10 })).not.toBe(first);
    });
});
