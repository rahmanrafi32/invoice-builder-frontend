import { z } from "zod/mini";
import dayjs from "dayjs";
import type { CreateInvoiceInput } from "./api";

export const invoiceFormSchema = z.object({
    clientId: z.string().check(z.minLength(1, "Please select a client")),
    month: z.date({ message: "Please pick a month" }),
    amount: z.string().check(
        z.trim(),
        z.minLength(1, "Amount is required"),
        z.regex(/^\d+(\.\d{1,2})?$/, "Enter an amount with at most 2 decimals"),
        z.refine((value) => Number(value) > 0, "Amount must be greater than 0"),
        z.refine((value) => Number(value) <= 99_999_999.99, "Amount is too large"),
    ),
});

export type InvoiceFormValues = z.input<typeof invoiceFormSchema>;

export function toCreateInvoiceInput(values: InvoiceFormValues): CreateInvoiceInput {
    return {
        clientId: values.clientId,
        month: dayjs(values.month).format("YYYY-MM"),
        amount: Number(values.amount),
    };
}
