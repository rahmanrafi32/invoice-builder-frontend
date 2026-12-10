import type { QueryClient } from "@tanstack/react-query";
import type { FileLinks, Invoice } from "@/types/api";
import { fetchInvoice } from "./api";

/** Links that expire sooner than this are renewed before use. */
const MIN_REMAINING_MS = 60_000;

export interface PdfLinks {
    previewUrl: string;
    downloadUrl: string;
}

/** The invoice's own PDF, or the payment advice uploaded when it was marked paid. */
export type InvoiceFile = "invoice" | "paymentAdvice";

function fileLinks(invoice: Invoice, file: InvoiceFile): FileLinks | null {
    if (file === "paymentAdvice") return invoice.paymentAdvice;
    const { pdfPreviewUrl, pdfDownloadUrl, pdfUrlExpiresAt } = invoice;
    if (!pdfPreviewUrl || !pdfDownloadUrl) return null;
    return { previewUrl: pdfPreviewUrl, downloadUrl: pdfDownloadUrl, expiresAt: pdfUrlExpiresAt };
}

/**
 * The API returns signed file links that expire (default: after 1 hour). A list loaded a while
 * ago may hold expired links, so they are checked before use.
 */
export function usableLinks(
    invoice: Invoice,
    file: InvoiceFile = "invoice",
    now = Date.now(),
): PdfLinks | null {
    const links = fileLinks(invoice, file);
    if (!links) return null;
    // `null` expiry: a legacy public link that never expires.
    if (links.expiresAt && new Date(links.expiresAt).getTime() - now < MIN_REMAINING_MS) {
        return null;
    }
    return { previewUrl: links.previewUrl, downloadUrl: links.downloadUrl };
}

/** Returns working links for the file, fetching new ones from the API when needed. */
export async function getPdfLinks(
    queryClient: QueryClient,
    invoice: Invoice,
    file: InvoiceFile = "invoice",
): Promise<PdfLinks> {
    const links =
        usableLinks(invoice, file) ??
        usableLinks(await fetchInvoice(queryClient, invoice.id), file);
    if (!links) {
        throw new Error(
            file === "invoice"
                ? "The PDF for this invoice is not available."
                : "No payment advice was uploaded for this invoice.",
        );
    }
    return links;
}
