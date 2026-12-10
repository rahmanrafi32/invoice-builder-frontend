import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { api } from "./api-client";
import { sessionStore } from "./session";
import { API, server } from "@/test/server";
import { signIn } from "@/test/render";

const bearer = (request: Request) => request.headers.get("Authorization");

describe("api client", () => {
    it("sends the access token", async () => {
        signIn();
        server.use(http.get(`${API}/me`, ({ request }) => HttpResponse.json(bearer(request))));

        await expect(api.get("/me").then((r) => r.data)).resolves.toBe("Bearer access-1");
    });

    it("renews an expired token once for concurrent requests and retries them", async () => {
        signIn();
        let refreshCalls = 0;
        server.use(
            http.get(`${API}/data/:id`, ({ request, params }) =>
                bearer(request) === "Bearer access-2"
                    ? HttpResponse.json({ id: params.id })
                    : HttpResponse.json({ message: "Unauthorized" }, { status: 401 }),
            ),
            http.post(`${API}/auth/refresh`, async ({ request }) => {
                refreshCalls++;
                expect(await request.json()).toEqual({ refresh_token: "refresh-1" });
                return HttpResponse.json({ access_token: "access-2", refresh_token: "refresh-2" });
            }),
        );

        const results = await Promise.all(
            ["a", "b", "c"].map((id) => api.get(`/data/${id}`).then((r) => r.data)),
        );

        expect(results).toEqual([{ id: "a" }, { id: "b" }, { id: "c" }]);
        expect(refreshCalls).toBe(1);
        expect(sessionStore.get()).toMatchObject({
            accessToken: "access-2",
            refreshToken: "refresh-2",
        });
    });

    it("uses a token another tab already renewed instead of refreshing again", async () => {
        signIn();
        let refreshCalls = 0;
        server.use(
            http.get(`${API}/data`, ({ request }) => {
                if (bearer(request) === "Bearer access-2") return HttpResponse.json("ok");
                // Meanwhile, another tab renews the tokens.
                localStorage.setItem("token", "access-2");
                localStorage.setItem("refresh_token", "refresh-2");
                return HttpResponse.json({}, { status: 401 });
            }),
            http.post(`${API}/auth/refresh`, () => {
                refreshCalls++;
                return HttpResponse.json({}, { status: 401 });
            }),
        );

        await expect(api.get("/data").then((r) => r.data)).resolves.toBe("ok");
        expect(refreshCalls).toBe(0);
    });

    it("ends the session when the refresh token is rejected", async () => {
        signIn();
        server.use(
            http.get(`${API}/data`, () => HttpResponse.json({}, { status: 401 })),
            http.post(`${API}/auth/refresh`, () => HttpResponse.json({}, { status: 401 })),
        );

        await expect(api.get("/data")).rejects.toMatchObject({ response: { status: 401 } });
        expect(sessionStore.get()).toBeNull();
        expect(localStorage.getItem("token")).toBeNull();
    });

    it("keeps the session when the refresh fails for a transient reason", async () => {
        signIn();
        server.use(
            http.get(`${API}/data`, () => HttpResponse.json({}, { status: 401 })),
            http.post(`${API}/auth/refresh`, () => HttpResponse.json({}, { status: 503 })),
        );

        await expect(api.get("/data")).rejects.toMatchObject({ response: { status: 503 } });
        expect(sessionStore.get()?.refreshToken).toBe("refresh-1");
    });

    it("does not try to refresh when login credentials are wrong", async () => {
        let refreshCalls = 0;
        server.use(
            http.post(`${API}/auth/login`, () => HttpResponse.json({}, { status: 401 })),
            http.post(`${API}/auth/refresh`, () => {
                refreshCalls++;
                return HttpResponse.json({});
            }),
        );

        await expect(api.post("/auth/login", {})).rejects.toMatchObject({
            response: { status: 401 },
        });
        expect(refreshCalls).toBe(0);
    });
});
