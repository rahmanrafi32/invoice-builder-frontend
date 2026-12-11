import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { authResponse } from "@/test/fixtures";
import { renderApp } from "@/test/render";
import { API, server } from "@/test/server";
import { sessionStore } from "@/lib/session";
import RegisterPage from "./RegisterPage";

describe("RegisterPage", () => {
    it("validates each step and registers with the sender copied from the account", async () => {
        let body: Record<string, unknown> = {};
        server.use(
            http.post(`${API}/auth/register`, async ({ request }) => {
                body = (await request.json()) as Record<string, unknown>;
                return HttpResponse.json(authResponse(), { status: 201 });
            }),
        );
        const { user } = renderApp(<RegisterPage />);
        const next = () => user.click(screen.getByRole("button", { name: /next/i }));

        await next();
        expect(await screen.findByText("Email is required")).toBeInTheDocument();
        expect(screen.getByText(/step 1 of 4/i)).toBeInTheDocument();

        await user.type(screen.getByLabelText("Email Address *"), "jane@example.com");
        await user.type(screen.getByLabelText("Full Name *"), "Jane Doe");
        await user.type(screen.getByLabelText("Password *"), "Str0ng!pass");
        await user.type(screen.getByLabelText("Confirm Password *"), "Str0ng!pass");
        await next();

        expect(await screen.findByText(/step 2 of 4/i)).toBeInTheDocument();
        await user.type(screen.getByLabelText("Business Phone *"), "+1 555");
        await user.type(screen.getByLabelText("Address *"), "1 Main St");
        await user.type(screen.getByLabelText("City *"), "Springfield");
        await user.type(screen.getByLabelText("Country *"), "USA");
        await next();

        expect(await screen.findByText(/step 3 of 4/i)).toBeInTheDocument();
        await user.type(screen.getByLabelText("Bank Name *"), "First Bank");
        await user.type(screen.getByLabelText("Branch Name *"), "Main");
        await user.type(screen.getByLabelText("Account Number *"), "123");
        await user.type(screen.getByLabelText("Account Holder Name *"), "Jane Doe");
        await next();

        expect(await screen.findByText(/step 4 of 4/i)).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Create Account" }));

        expect(await screen.findByText(/registration successful/i)).toBeInTheDocument();
        expect(body).toMatchObject({
            email: "jane@example.com",
            senderName: "Jane Doe",
            senderEmail: "jane@example.com",
            defaultCurrency: "USD",
            defaultPaymentTermsDays: 7,
        });
        expect(body).not.toHaveProperty("confirmPassword");
        expect(sessionStore.get()).not.toBeNull();
    });
});
