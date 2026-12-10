import { describe, expect, it } from "vitest";
import { registerFormSchema, toRegisterInput } from "./schemas";
import { profileSchema } from "@/features/profile/schemas";
import { invoiceFormSchema } from "@/features/invoices/schemas";

const registration = {
    email: "  Jane@Example.com ",
    name: "Jane Doe",
    password: "Str0ng!pass",
    confirmPassword: "Str0ng!pass",
    senderPhone: "+1 555",
    senderAddress: "1 Main St",
    senderCity: "Springfield",
    senderCountry: "USA",
    senderTaxId: "",
    bankName: "Bank",
    branchName: "Main",
    accountNumber: "123",
    accountHolderName: "Jane Doe",
    routingCode: "",
    swiftCode: "",
    invoicePrefix: "INV",
    defaultCurrency: "usd",
    defaultPaymentTermsDays: "14",
};

describe("registration", () => {
    it("normalises the input and fills the sender from the account", () => {
        const input = toRegisterInput(registerFormSchema.parse(registration));
        expect(input).toMatchObject({
            email: "Jane@Example.com",
            senderName: "Jane Doe",
            senderEmail: "Jane@Example.com",
            defaultCurrency: "USD",
            defaultPaymentTermsDays: 14,
        });
        expect(input).not.toHaveProperty("confirmPassword");
    });

    it("applies the API's password rules (any special character counts)", () => {
        const withPassword = (password: string) =>
            registerFormSchema.safeParse({
                ...registration,
                password,
                confirmPassword: password,
            }).success;
        expect(withPassword("Str0ng.pass")).toBe(true);
        expect(withPassword("weakpass1!")).toBe(false); // no uppercase
        expect(withPassword(`Aa1!${"x".repeat(70)}`)).toBe(false); // over bcrypt's 72 bytes
    });

    it("rejects mismatching passwords", () => {
        const result = registerFormSchema.safeParse({ ...registration, confirmPassword: "x" });
        expect(result.error?.issues[0].path).toEqual(["confirmPassword"]);
    });
});

describe("profile", () => {
    it("requires the same fields as registration, not the optional bank codes", () => {
        const result = profileSchema.safeParse({
            ...registration,
            senderName: "Jane",
            senderEmail: "jane@example.com",
        });
        expect(result.success).toBe(true);
    });
});

describe("invoice form", () => {
    const valid = { clientId: "id", month: new Date(2025, 3, 1), amount: "1500.50" };

    it("accepts positive amounts with up to 2 decimals", () => {
        expect(invoiceFormSchema.safeParse(valid).success).toBe(true);
        expect(invoiceFormSchema.safeParse({ ...valid, amount: "10.555" }).success).toBe(false);
        expect(invoiceFormSchema.safeParse({ ...valid, amount: "0" }).success).toBe(false);
        expect(invoiceFormSchema.safeParse({ ...valid, amount: "100000000" }).success).toBe(false);
    });
});
