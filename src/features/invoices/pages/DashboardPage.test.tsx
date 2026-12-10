import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { client, invoice, page } from "@/test/fixtures";
import { renderApp, signIn } from "@/test/render";
import { API, server } from "@/test/server";
import DashboardPage from "./DashboardPage";

function mockApi(invoices = [invoice()]) {
    const requests: URLSearchParams[] = [];
    server.use(
        http.get(`${API}/clients`, () => HttpResponse.json(page([client]))),
        http.get(`${API}/invoices`, ({ request }) => {
            requests.push(new URL(request.url).searchParams);
            return HttpResponse.json(page(invoices));
        }),
    );
    return requests;
}

const table = () => screen.getAllByRole("table")[0];

describe("DashboardPage", () => {
    it("lists invoices with formatted values", async () => {
        signIn();
        mockApi();
        renderApp(<DashboardPage />);

        const row = (await within(table()).findByText("Acme Corp")).closest("tr")!;
        expect(row).toHaveTextContent("April 2025");
        expect(row).toHaveTextContent("$1,000.00");
        expect(row).toHaveTextContent("Apr 30, 2025");
    });

    it("keeps filters in the URL and sends them to the API", async () => {
        signIn();
        const requests = mockApi();
        const { router } = renderApp(<DashboardPage />, {
            initialPath: `/?clientId=${client.id}&month=2025-04&page=2`,
        });

        await waitFor(() => expect(requests).toHaveLength(1));
        expect(Object.fromEntries(requests[0])).toEqual({
            page: "2",
            limit: "10",
            clientId: client.id,
            month: "2025-04",
        });
        expect(await screen.findByText("Filtered by:")).toBeInTheDocument();

        await screen.findByRole("button", { name: "Reset" }).then((reset) => reset.click());
        await waitFor(() => expect(router.state.location.search).toBe(""));
    });

    it("ignores malformed filter values in the URL", async () => {
        signIn();
        const requests = mockApi();
        renderApp(<DashboardPage />, { initialPath: "/?clientId=x' OR 1=1&month=2025-13" });

        await waitFor(() => expect(requests).toHaveLength(1));
        expect(requests[0].get("clientId")).toBeNull();
        expect(requests[0].get("month")).toBeNull();
    });

    it("renews expired PDF links before previewing", async () => {
        signIn();
        const expired = invoice({ pdfUrlExpiresAt: new Date(Date.now() - 1000).toISOString() });
        mockApi([expired]);
        server.use(
            http.get(`${API}/invoices/${expired.id}`, () =>
                HttpResponse.json(invoice({ pdfPreviewUrl: "https://api.cloudinary.com/fresh" })),
            ),
        );
        const { user } = renderApp(<DashboardPage />);

        await user.click((await screen.findAllByRole("button", { name: "Preview invoice #1" }))[0]);

        const dialog = await screen.findByRole("dialog");
        expect(within(dialog).getByTitle("Invoice #1 PDF")).toHaveAttribute(
            "src",
            "https://api.cloudinary.com/fresh",
        );
    });

    it("downloads with the current link", async () => {
        signIn();
        mockApi();
        const assign = vi.fn();
        vi.spyOn(window, "location", "get").mockReturnValue({
            ...window.location,
            assign,
        });
        const { user } = renderApp(<DashboardPage />);

        await user.click(
            (await screen.findAllByRole("button", { name: "Download invoice #1" }))[0],
        );

        await waitFor(() => expect(assign).toHaveBeenCalledWith(invoice().pdfDownloadUrl));
    });

    it("deletes an invoice after confirmation", async () => {
        signIn();
        mockApi();
        const deleted = vi.fn();
        server.use(
            http.delete(`${API}/invoices/:id`, ({ params }) => {
                deleted(params.id);
                return HttpResponse.json({ message: "deleted" });
            }),
        );
        const { user } = renderApp(<DashboardPage />);

        await user.click((await screen.findAllByRole("button", { name: "Delete invoice #1" }))[0]);
        const dialog = await screen.findByRole("alertdialog");
        await user.click(within(dialog).getByRole("button", { name: "Confirm Delete" }));

        await waitFor(() => expect(deleted).toHaveBeenCalledWith(invoice().id));
        expect(await screen.findByText("Invoice deleted")).toBeInTheDocument();
    });
});
