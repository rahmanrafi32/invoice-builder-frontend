import { describe, expect, it } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getErrorMessage, isClientError } from "./errors";

function httpError(status: number, data: unknown): AxiosError {
    const config = { headers: new AxiosHeaders() };
    return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
        status,
        statusText: "",
        headers: {},
        config,
        data,
    });
}

describe("getErrorMessage", () => {
    it("uses the API message, joining validation errors", () => {
        expect(getErrorMessage(httpError(409, { message: "Email already registered" }))).toBe(
            "Email already registered",
        );
        expect(
            getErrorMessage(
                httpError(400, { message: ["amount must be positive", "month is invalid"] }),
            ),
        ).toBe("Amount must be positive. month is invalid");
    });

    it("explains network failures, timeouts and rate limiting", () => {
        expect(getErrorMessage(new AxiosError("Network Error", "ERR_NETWORK"))).toMatch(
            /cannot reach the server/i,
        );
        expect(getErrorMessage(new AxiosError("timeout", "ECONNABORTED"))).toMatch(/timed out/i);
        expect(getErrorMessage(httpError(429, {}))).toMatch(/too many requests/i);
    });

    it("falls back for unknown errors", () => {
        expect(getErrorMessage(httpError(500, ""), "Could not save")).toBe("Could not save");
        expect(getErrorMessage("boom")).toBe("Something went wrong");
    });
});

describe("isClientError", () => {
    it("is true only for 4xx responses", () => {
        expect(isClientError(httpError(404, {}))).toBe(true);
        expect(isClientError(httpError(500, {}))).toBe(false);
        expect(isClientError(new AxiosError("Network Error", "ERR_NETWORK"))).toBe(false);
    });
});
