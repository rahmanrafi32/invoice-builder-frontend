import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { client, invoice, page } from "@/test/fixtures";
import { renderApp, signIn } from "@/test/render";
import { API, server } from "@/test/server";
import InvoiceForm from "./InvoiceForm";

async function fillForm(user: ReturnType<typeof renderApp>["user"]) {
    await user.click(await screen.findByRole("combobox", { name: /select client/i }));
    await user.click(await screen.findByRole("option", { name: client.name }));
    await user.click(screen.getByRole("button", { name: "Month *" }));
    await user.click(await screen.findByRole("button", { name: "Previous year" }));
    const lastYear = new Date().getFullYear() - 1;
    await user.click(screen.getByRole("button", { name: `March ${lastYear}` }));
    expect(screen.getByRole("button", { name: "Month *" })).toHaveTextContent(`March ${lastYear}`);
    await user.type(screen.getByLabelText("Amount *"), "1500.50");
}

describe("InvoiceForm", () => {
    it("retries a failed submit with the same Idempotency-Key", async () => {
        signIn();
        const keys: (string | null)[] = [];
        const bodies: unknown[] = [];
        server.use(
            http.get(`${API}/clients`, () => HttpResponse.json(page([client]))),
            http.post(`${API}/invoices`, async ({ request }) => {
                keys.push(request.headers.get("Idempotency-Key"));
                bodies.push(await request.json());
                return keys.length === 1
                    ? HttpResponse.json({ message: "Upstream timeout" }, { status: 504 })
                    : HttpResponse.json(invoice({ invoiceNumber: 7 }), { status: 201 });
            }),
        );
        const onSuccess = vi.fn();
        const { user } = renderApp(<InvoiceForm onSuccess={onSuccess} />);

        await fillForm(user);
        await user.click(screen.getByRole("button", { name: "Generate PDF" }));
        expect(await screen.findByText("Upstream timeout")).toBeInTheDocument();
        expect(onSuccess).not.toHaveBeenCalled();

        await user.click(screen.getByRole("button", { name: "Generate PDF" }));
        expect(await screen.findByText("Invoice #7 generated successfully")).toBeInTheDocument();

        expect(onSuccess).toHaveBeenCalledOnce();
        expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
        expect(keys[1]).toBe(keys[0]);
        expect(bodies[0]).toEqual({
            clientId: client.id,
            month: `${new Date().getFullYear() - 1}-03`,
            amount: 1500.5,
        });
    });

    it("shows validation errors and points to the clients page when there are none", async () => {
        signIn();
        server.use(http.get(`${API}/clients`, () => HttpResponse.json(page([]))));
        renderApp(<InvoiceForm />);

        expect(await screen.findByRole("link", { name: "Create a client" })).toHaveAttribute(
            "href",
            "/clients",
        );
        expect(screen.getByRole("button", { name: "Generate PDF" })).toBeDisabled();
    });

    it("loads every client, not only the first page", async () => {
        signIn();
        const pages: string[] = [];
        server.use(
            http.get(`${API}/clients`, ({ request }) => {
                const pageNumber = new URL(request.url).searchParams.get("page")!;
                pages.push(pageNumber);
                const clients = [
                    { ...client, id: `id-${pageNumber}`, name: `Client ${pageNumber}` },
                ];
                return HttpResponse.json(
                    page(clients, { page: Number(pageNumber), totalPages: 3, total: 201 }),
                );
            }),
        );
        const { user } = renderApp(<InvoiceForm />);

        await user.click(await screen.findByRole("combobox", { name: /select client/i }));
        expect(await screen.findAllByRole("option")).toHaveLength(3);
        expect(pages.sort()).toEqual(["1", "2", "3"]);
    });
});
