import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { client, page } from "@/test/fixtures";
import { renderApp, signIn } from "@/test/render";
import { API, server } from "@/test/server";
import ClientsPage from "./ClientsPage";

describe("ClientsPage", () => {
    it("searches on the server and keeps the search in the URL", async () => {
        signIn();
        const searches: (string | null)[] = [];
        server.use(
            http.get(`${API}/clients`, ({ request }) => {
                const search = new URL(request.url).searchParams.get("search");
                searches.push(search);
                return HttpResponse.json(page(search ? [] : [client]));
            }),
        );
        const { user, router } = renderApp(<ClientsPage />);

        expect(await screen.findByText("Acme Corp")).toBeInTheDocument();
        await user.type(screen.getByRole("searchbox", { name: /search clients/i }), "zzz");

        expect(await screen.findByText(/no clients match/i)).toBeInTheDocument();
        await waitFor(() => expect(router.state.location.search).toBe("?q=zzz"));
        expect(searches.at(-1)).toBe("zzz");
    });

    it("creates a client with an Idempotency-Key and refreshes the list", async () => {
        signIn();
        let clients = [client];
        let idempotencyKey: string | null = null;
        server.use(
            http.get(`${API}/clients`, () => HttpResponse.json(page(clients))),
            http.post(`${API}/clients`, async ({ request }) => {
                idempotencyKey = request.headers.get("Idempotency-Key");
                const body = (await request.json()) as typeof client;
                const created = { ...client, ...body, id: "new-id" };
                clients = [...clients, created];
                return HttpResponse.json(created, { status: 201 });
            }),
        );
        const { user } = renderApp(<ClientsPage />);

        await user.click(await screen.findByRole("button", { name: "New Client" }));
        const dialog = await screen.findByRole("dialog");
        await user.click(within(dialog).getByRole("button", { name: "Save Client" }));
        expect(await within(dialog).findByText("Client name is required")).toBeInTheDocument();

        await user.type(within(dialog).getByLabelText("Client Name *"), "Globex");
        await user.type(within(dialog).getByLabelText("Email *"), "billing@globex.test");
        await user.type(within(dialog).getByLabelText("Phone *"), "+1 555");
        await user.type(within(dialog).getByLabelText("Address *"), "1 Globex Way");
        await user.type(within(dialog).getByLabelText("City *"), "Cypress Creek");
        await user.type(within(dialog).getByLabelText("Country *"), "USA");
        await user.click(within(dialog).getByRole("button", { name: "Save Client" }));

        expect(await screen.findByText("Globex")).toBeInTheDocument();
        expect(idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("only links safe website URLs", async () => {
        signIn();
        server.use(
            http.get(`${API}/clients`, () =>
                HttpResponse.json(
                    page([
                        { ...client, id: "a", name: "Safe", website: "example.com" },
                        { ...client, id: "b", name: "Evil", website: "javascript:alert(1)" },
                    ]),
                ),
            ),
        );
        renderApp(<ClientsPage />);

        expect(await screen.findByRole("link", { name: "example.com" })).toHaveAttribute(
            "href",
            "https://example.com/",
        );
        expect(screen.queryByRole("link", { name: "javascript:alert(1)" })).toBeNull();
    });
});
