import type { QueryClient } from "@tanstack/react-query";
import type { Invoice } from "@/types/api";
import { fetchInvoice } from "./api";

/** Links that expire sooner than this are renewed before use. */
const MIN_REMAINING_MS = 60_000;

export interface PdfLinks {
    previewUrl: string;
    downloadUrl: string;
}

/**
 * The API returns signed PDF links that expire (default: after 1 hour). A list loaded a while
 * ago may hold expired links, so they are checked before use.
 */
export function usableLinks(invoice: Invoice, now = Date.now()): PdfLinks | null {
    const { pdfPreviewUrl, pdfDownloadUrl, pdfUrlExpiresAt } = invoice;
    if (!pdfPreviewUrl || !pdfDownloadUrl) return null;
    // `null` expiry: a legacy public link that never expires.
    if (pdfUrlExpiresAt && new Date(pdfUrlExpiresAt).getTime() - now < MIN_REMAINING_MS) {
        return null;
    }
    return { previewUrl: pdfPreviewUrl, downloadUrl: pdfDownloadUrl };
}

/** Returns working links for the invoice, fetching new ones from the API when needed. */
export async function getPdfLinks(queryClient: QueryClient, invoice: Invoice): Promise<PdfLinks> {
    const links = usableLinks(invoice) ?? usableLinks(await fetchInvoice(queryClient, invoice.id));
    if (!links) throw new Error("The PDF for this invoice is not available.");
    return links;
}
