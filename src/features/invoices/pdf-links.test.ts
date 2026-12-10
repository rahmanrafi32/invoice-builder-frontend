import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { invoice } from "@/test/fixtures";
import { API, server } from "@/test/server";
import { createTestQueryClient } from "@/test/render";
import { getPdfLinks, usableLinks } from "./pdf-links";

describe("PDF links", () => {
    it("uses links that are valid for more than a minute", () => {
        expect(usableLinks(invoice())).toEqual({
            previewUrl: invoice().pdfPreviewUrl,
            downloadUrl: invoice().pdfDownloadUrl,
        });
    });

    it("rejects links that expire soon or have expired", () => {
        const soon = new Date(Date.now() + 30_000).toISOString();
        expect(usableLinks(invoice({ pdfUrlExpiresAt: soon }))).toBeNull();
        expect(usableLinks(invoice({ pdfPreviewUrl: null }))).toBeNull();
    });

    it("treats legacy links without an expiry as valid", () => {
        expect(usableLinks(invoice({ pdfUrlExpiresAt: null }))).not.toBeNull();
    });

    it("fetches fresh links from the API when the stored ones expired", async () => {
        const stale = invoice({ pdfUrlExpiresAt: new Date(Date.now() - 1000).toISOString() });
        server.use(
            http.get(`${API}/invoices/${stale.id}`, () =>
                HttpResponse.json(invoice({ pdfPreviewUrl: "https://fresh/preview" })),
            ),
        );

        const links = await getPdfLinks(createTestQueryClient(), stale);
        expect(links.previewUrl).toBe("https://fresh/preview");
    });
});
