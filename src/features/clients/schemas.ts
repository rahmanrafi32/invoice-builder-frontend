import { z } from "zod/mini";
import type { Client } from "@/types/api";

const required = (label: string, max = 255) =>
    z
        .string()
        .check(
            z.trim(),
            z.minLength(1, `${label} is required`),
            z.maxLength(max, `${label} is too long`),
        );

export const clientSchema = z.object({
    name: required("Client name"),
    email: z.pipe(required("Email"), z.email("Please enter a valid email address")),
    phone: required("Phone", 50),
    address: required("Address", 1000),
    city: required("City"),
    country: required("Country"),
    taxId: z.string().check(z.trim(), z.maxLength(100, "Tax ID is too long")),
    website: z.string().check(z.trim(), z.maxLength(255, "Website is too long")),
});

export type ClientInput = z.infer<typeof clientSchema>;

export const EMPTY_CLIENT: ClientInput = {
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    country: "",
    taxId: "",
    website: "",
};

export function toClientFormValues(client: Client): ClientInput {
    return {
        name: client.name,
        email: client.email,
        phone: client.phone ?? "",
        address: client.address,
        city: client.city ?? "",
        country: client.country ?? "",
        taxId: client.taxId ?? "",
        website: client.website ?? "",
    };
}
