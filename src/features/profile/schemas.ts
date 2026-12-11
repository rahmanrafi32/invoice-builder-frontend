import { z } from "zod/mini";
import type { User } from "@/types/api";

const required = (label: string, max = 255) =>
    z
        .string()
        .check(
            z.trim(),
            z.minLength(1, `${label} is required`),
            z.maxLength(max, `${label} is too long`),
        );
const optional = (max = 255) => z.string().check(z.trim(), z.maxLength(max, "Too long"));

/**
 * Profile rules, shared by registration and the profile page so a profile that could be
 * registered can always be saved again. Limits mirror the API.
 */
export const profileSchema = z.object({
    name: required("Name"),
    senderName: required("Sender name"),
    senderEmail: z.pipe(required("Sender email"), z.email("Please enter a valid email address")),
    senderPhone: required("Phone", 50),
    senderAddress: required("Address", 1000),
    senderCity: required("City"),
    senderCountry: required("Country"),
    senderTaxId: optional(100),

    bankName: required("Bank name"),
    branchName: required("Branch name"),
    accountNumber: required("Account number", 100),
    accountHolderName: required("Account holder name"),
    routingCode: optional(100),
    swiftCode: optional(50),

    invoicePrefix: required("Invoice prefix", 20),
    defaultCurrency: z
        .string()
        .check(z.trim(), z.toUpperCase(), z.regex(/^[A-Z]{3}$/, "Please choose a currency")),
    defaultPaymentTermsDays: z.coerce
        .number<string | number>({ message: "Payment terms must be a number" })
        .check(
            z.multipleOf(1, "Payment terms must be a whole number of days"),
            z.gte(0, "Payment terms cannot be negative"),
            z.lte(365, "Payment terms can be at most 365 days"),
        ),
});

export type ProfileFormValues = z.input<typeof profileSchema>;
export type ProfileInput = z.output<typeof profileSchema>;

/** Form values for a user: optional API fields are `null`, inputs need strings. */
export function toProfileFormValues(user: User): ProfileFormValues {
    return {
        name: user.name,
        senderName: user.senderName,
        senderEmail: user.senderEmail,
        senderPhone: user.senderPhone ?? "",
        senderAddress: user.senderAddress,
        senderCity: user.senderCity ?? "",
        senderCountry: user.senderCountry ?? "",
        senderTaxId: user.senderTaxId ?? "",
        bankName: user.bankName,
        branchName: user.branchName ?? "",
        accountNumber: user.accountNumber,
        accountHolderName: user.accountHolderName,
        routingCode: user.routingCode ?? "",
        swiftCode: user.swiftCode ?? "",
        invoicePrefix: user.invoicePrefix,
        defaultCurrency: user.defaultCurrency,
        defaultPaymentTermsDays: user.defaultPaymentTermsDays,
    };
}
