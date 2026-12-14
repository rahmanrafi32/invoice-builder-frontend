import { describe, expect, it, vi } from "vitest";
import dayjs from "dayjs";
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

        await user.click(
            (await screen.findAllByRole("button", { name: "More actions for invoice #1" }))[0],
        );
        await user.click(await screen.findByRole("menuitem", { name: "Delete invoice" }));
        const dialog = await screen.findByRole("alertdialog");
        await user.click(within(dialog).getByRole("button", { name: "Confirm Delete" }));

        await waitFor(() => expect(deleted).toHaveBeenCalledWith(invoice().id));
        expect(await screen.findByText("Invoice deleted")).toBeInTheDocument();
    });

    describe("payment", () => {
        const paidAt = "2026-12-10";
        const advice = {
            previewUrl: "https://api.cloudinary.com/advice?inline",
            downloadUrl: "https://api.cloudinary.com/advice?attachment=true",
            expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        };

        /** Records the multipart body of each mark-paid request. */
        function mockMarkPaid() {
            const bodies: (File | null)[] = [];
            const dates: (string | null)[] = [];
            server.use(
                http.post(`${API}/invoices/:id/payment`, async ({ request }) => {
                    const isMultipart = request.headers
                        .get("content-type")
                        ?.startsWith("multipart/form-data");
                    const form = isMultipart ? await request.formData() : null;
                    bodies.push((form?.get("paymentAdvice") as File | null) ?? null);
                    dates.push((form?.get("paidAt") as string | null) ?? null);
                    return HttpResponse.json(invoice({ paidAt }));
                }),
            );
            return { bodies, dates };
        }

        it("shows the payment status of each invoice", async () => {
            signIn();
            mockApi([
                invoice({ dueDate: "2999-01-07" }),
                invoice({ id: "paid-1", invoiceNumber: 2, paidAt }),
            ]);
            renderApp(<DashboardPage />);

            const unpaidRow = (await within(table()).findByText("#1")).closest("tr")!;
            expect(unpaidRow).toHaveTextContent("Unpaid");
            const paidRow = within(table()).getByText("#2").closest("tr")!;
            expect(paidRow).toHaveTextContent("Paid");
            const paidOn = within(paidRow).getByText("Dec 10, 2026");
            expect(paidOn).toHaveAttribute("title", "Paid on Dec 10, 2026");
        });

        it("flags unpaid invoices past their due date as overdue", async () => {
            signIn();
            mockApi([
                invoice({ dueDate: "2020-01-07" }),
                invoice({ id: "x", invoiceNumber: 2, dueDate: "2999-01-07" }),
            ]);
            renderApp(<DashboardPage />);

            const overdue = (await within(table()).findByText("#1")).closest("tr")!;
            expect(overdue).toHaveTextContent("Overdue");
            expect(within(table()).getByText("#2").closest("tr")).toHaveTextContent("Unpaid");
        });

        it("marks an invoice as paid with an uploaded payment advice", async () => {
            signIn();
            mockApi();
            const { bodies } = mockMarkPaid();
            const { user } = renderApp(<DashboardPage />);

            await user.click(
                (await screen.findAllByRole("button", { name: "Mark invoice #1 as paid" }))[0],
            );
            const dialog = await screen.findByRole("dialog");
            const file = new File(["%PDF-1.7"], "advice.pdf", { type: "application/pdf" });
            await user.upload(within(dialog).getByLabelText(/payment advice/i), file);
            await user.click(
                within(dialog).getByRole("button", { name: "Upload and mark as paid" }),
            );

            await waitFor(() => expect(bodies).toHaveLength(1));
            // jsdom drops the file name on the way to the mock server; the API ignores it anyway.
            expect(await bodies[0]?.text()).toBe("%PDF-1.7");
            expect(await screen.findByText("Invoice #1 marked as paid")).toBeInTheDocument();
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        });

        it("marks an invoice as paid without a payment advice", async () => {
            signIn();
            mockApi();
            const { bodies, dates } = mockMarkPaid();
            const { user } = renderApp(<DashboardPage />);

            await user.click(
                (await screen.findAllByRole("button", { name: "Mark invoice #1 as paid" }))[0],
            );
            await user.click(
                within(await screen.findByRole("dialog")).getByRole("button", {
                    name: "Mark as paid",
                }),
            );

            await waitFor(() => expect(bodies).toEqual([null]));
            // Defaults to today, in the user's time zone.
            expect(dates).toEqual([dayjs().format("YYYY-MM-DD")]);
        });

        it("marks an invoice as paid on a chosen date, but not a future one", async () => {
            signIn();
            mockApi();
            const { dates } = mockMarkPaid();
            const { user } = renderApp(<DashboardPage />);

            await user.click(
                (await screen.findAllByRole("button", { name: "Mark invoice #1 as paid" }))[0],
            );
            const dialog = await screen.findByRole("dialog");
            const date = within(dialog).getByLabelText("Payment date");
            expect(date).toHaveValue(dayjs().format("YYYY-MM-DD"));

            await user.clear(date);
            await user.type(date, dayjs().add(1, "day").format("YYYY-MM-DD"));
            expect(within(dialog).getByRole("alert")).toHaveTextContent("cannot be in the future");
            expect(within(dialog).getByRole("button", { name: "Mark as paid" })).toBeDisabled();

            await user.clear(date);
            await user.type(date, "2026-12-01");
            await user.click(within(dialog).getByRole("button", { name: "Mark as paid" }));

            await waitFor(() => expect(dates).toEqual(["2026-12-01"]));
        });

        it("refuses files over 10 MB before uploading", async () => {
            signIn();
            mockApi();
            const { bodies } = mockMarkPaid();
            const { user } = renderApp(<DashboardPage />);

            await user.click(
                (await screen.findAllByRole("button", { name: "Mark invoice #1 as paid" }))[0],
            );
            const dialog = await screen.findByRole("dialog");
            const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf", {
                type: "application/pdf",
            });
            await user.upload(within(dialog).getByLabelText(/payment advice/i), big);

            expect(within(dialog).getByRole("alert")).toHaveTextContent("10 MB or smaller");
            expect(
                within(dialog).getByRole("button", { name: "Upload and mark as paid" }),
            ).toBeDisabled();

            await user.click(within(dialog).getByRole("button", { name: "Remove file" }));
            expect(within(dialog).getByRole("button", { name: "Mark as paid" })).toBeEnabled();
            expect(bodies).toHaveLength(0);
        });

        it("shows the payment advice of a paid invoice", async () => {
            signIn();
            mockApi([invoice({ paidAt, paymentAdvice: advice })]);
            const { user } = renderApp(<DashboardPage />);

            await user.click(
                (
                    await screen.findAllByRole("button", {
                        name: "More actions for invoice #1",
                    })
                )[0],
            );
            await user.click(await screen.findByRole("menuitem", { name: "View payment advice" }));

            const dialog = await screen.findByRole("dialog");
            expect(within(dialog).getByTitle("Payment advice for invoice #1")).toHaveAttribute(
                "src",
                advice.previewUrl,
            );
        });

        it("marks a paid invoice as unpaid after confirmation", async () => {
            signIn();
            mockApi([invoice({ paidAt, paymentAdvice: advice })]);
            const undone = vi.fn();
            server.use(
                http.delete(`${API}/invoices/:id/payment`, ({ params }) => {
                    undone(params.id);
                    return HttpResponse.json(invoice());
                }),
            );
            const { user } = renderApp(<DashboardPage />);

            await user.click(
                (
                    await screen.findAllByRole("button", {
                        name: "More actions for invoice #1",
                    })
                )[0],
            );
            await user.click(await screen.findByRole("menuitem", { name: "Mark as unpaid" }));
            const dialog = await screen.findByRole("alertdialog");
            expect(dialog).toHaveTextContent("payment advice deleted");
            await user.click(within(dialog).getByRole("button", { name: "Mark as unpaid" }));

            await waitFor(() => expect(undone).toHaveBeenCalledWith(invoice().id));
            expect(await screen.findByText("Invoice #1 marked as unpaid")).toBeInTheDocument();
        });
    });
});
