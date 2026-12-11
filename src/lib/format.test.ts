import { describe, expect, it } from "vitest";
import { formatCurrency, formatDate, formatMonth } from "./format";

describe("format", () => {
    it("formats amounts in the invoice currency", () => {
        expect(formatCurrency(1234.5, "USD")).toBe("$1,234.50");
        expect(formatCurrency(1000, "EUR")).toBe("€1,000.00");
    });

    it("does not throw for an unknown currency code", () => {
        expect(formatCurrency(10, "NOT-A-CODE")).toBe("NOT-A-CODE 10.00");
    });

    it("formats months and dates", () => {
        expect(formatMonth("2025-04")).toBe("April 2025");
        expect(formatDate("2025-04-30")).toBe("Apr 30, 2025");
    });
});
