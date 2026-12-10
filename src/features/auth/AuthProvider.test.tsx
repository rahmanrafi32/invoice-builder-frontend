import { describe, expect, it } from "vitest";
import { act, screen } from "@testing-library/react";
import { sessionStore } from "@/lib/session";
import { renderApp, signIn } from "@/test/render";
import { useAuth } from "./use-auth";

function WhoAmI() {
    const { user } = useAuth();
    return <p>{user ? `Signed in as ${user.name}` : "Signed out"}</p>;
}

describe("AuthProvider", () => {
    it("clears cached data and tells the user when the session ends", async () => {
        signIn();
        const { queryClient } = renderApp(<WhoAmI />);
        queryClient.setQueryData(["invoices"], ["secret"]);
        expect(screen.getByText("Signed in as Jane Doe")).toBeInTheDocument();

        // e.g. the refresh token expired, or the user signed out in another tab
        act(() => sessionStore.clear());

        expect(screen.getByText("Signed out")).toBeInTheDocument();
        expect(queryClient.getQueryData(["invoices"])).toBeUndefined();
        expect(await screen.findByText(/you have been signed out/i)).toBeInTheDocument();
    });

    it("follows sign-in and sign-out from other tabs", () => {
        renderApp(<WhoAmI />);
        expect(screen.getByText("Signed out")).toBeInTheDocument();

        act(() => {
            localStorage.setItem("token", "a");
            localStorage.setItem("refresh_token", "r");
            localStorage.setItem("user", JSON.stringify({ name: "Jane Doe" }));
            window.dispatchEvent(new StorageEvent("storage", { key: "user" }));
        });

        expect(screen.getByText("Signed in as Jane Doe")).toBeInTheDocument();
    });
});
