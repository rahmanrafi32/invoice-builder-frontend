import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { ProtectedRoute, PublicOnlyRoute } from "@/app/routes/guards";
import { sessionStore } from "@/lib/session";
import { authResponse } from "@/test/fixtures";
import { renderApp } from "@/test/render";
import { API, server } from "@/test/server";
import LoginPage from "./LoginPage";

const routes = [
    { element: <PublicOnlyRoute />, children: [{ path: "/login", element: <LoginPage /> }] },
    {
        element: <ProtectedRoute />,
        children: [
            { path: "/", element: <h1>Dashboard</h1> },
            { path: "/clients", element: <h1>Clients</h1> },
        ],
    },
];

describe("LoginPage", () => {
    it("validates the form before calling the API", async () => {
        const { user } = renderApp(routes, { initialPath: "/login" });

        await user.click(screen.getByRole("button", { name: "Sign In" }));

        expect(await screen.findByText("Email is required")).toBeInTheDocument();
        expect(screen.getByText("Password is required")).toBeInTheDocument();
        expect(screen.getByLabelText("Email Address")).toHaveAttribute("aria-invalid", "true");
    });

    it("shows an inline error for wrong credentials", async () => {
        server.use(
            http.post(`${API}/auth/login`, () =>
                HttpResponse.json({ message: "Invalid credentials" }, { status: 401 }),
            ),
        );
        const { user } = renderApp(routes, { initialPath: "/login" });

        await user.type(screen.getByLabelText("Email Address"), "jane@example.com");
        await user.type(screen.getByLabelText("Password"), "wrong");
        await user.click(screen.getByRole("button", { name: "Sign In" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
        expect(sessionStore.get()).toBeNull();
    });

    it("signs in and returns to the page the user wanted", async () => {
        server.use(http.post(`${API}/auth/login`, () => HttpResponse.json(authResponse())));
        // Visiting a protected page while signed out redirects to the login page...
        const { user, router } = renderApp(routes, { initialPath: "/clients" });
        expect(await screen.findByRole("heading", { name: /sign in/i })).toBeInTheDocument();

        await user.type(screen.getByLabelText("Email Address"), "jane@example.com");
        await user.type(screen.getByLabelText("Password"), "Str0ng!pass");
        await user.click(screen.getByRole("button", { name: "Sign In" }));

        // ...and back after signing in.
        expect(await screen.findByRole("heading", { name: "Clients" })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe("/clients");
        expect(sessionStore.get()?.user.email).toBe("jane@example.com");
    });
});
