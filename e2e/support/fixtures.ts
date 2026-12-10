import { test as base, expect, type APIRequestContext, type Page } from "@playwright/test";
import { URLS } from "./stack";

export interface Account {
    email: string;
    password: string;
    name: string;
    accessToken: string;
    refreshToken: string;
    user: Record<string, unknown>;
}

let counter = 0;
export const uniqueEmail = (prefix = "user") =>
    `${prefix}-${Date.now()}-${++counter}@e2e.test`.toLowerCase();

export const PASSWORD = "Str0ng!Passw0rd";

/** e.g. "December 2026": the month button label in the month picker. */
export const THIS_MONTH = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

/** Registers an account directly through the API (faster than the 4-step form). */
export async function registerAccount(api: APIRequestContext, name = "E2E User"): Promise<Account> {
    const email = uniqueEmail();
    const response = await api.post(`${URLS.backend}/auth/register`, {
        data: {
            email,
            password: PASSWORD,
            name,
            senderName: name,
            senderEmail: email,
            senderPhone: "+1 555 0100",
            senderAddress: "1 Test Street",
            senderCity: "Testville",
            senderCountry: "USA",
            bankName: "Test Bank",
            branchName: "Main",
            accountNumber: "123456789",
            accountHolderName: name,
        },
    });
    expect(response.status(), await response.text()).toBe(201);
    const body = await response.json();
    return {
        email,
        password: PASSWORD,
        name,
        accessToken: body.access_token,
        refreshToken: body.refresh_token,
        user: body.user,
    };
}

export async function createClientViaApi(api: APIRequestContext, account: Account, name: string) {
    const response = await api.post(`${URLS.backend}/clients`, {
        headers: { Authorization: `Bearer ${account.accessToken}` },
        data: {
            name,
            email: `${name.toLowerCase().replace(/\W+/g, "")}@client.test`,
            address: "1 Client Road",
        },
    });
    expect(response.status(), await response.text()).toBe(201);
    return (await response.json()) as { id: string; name: string };
}

export async function countInvoices(api: APIRequestContext, account: Account): Promise<number> {
    // Sign in again: the stored access token may have expired during the test.
    const login = await api.post(`${URLS.backend}/auth/login`, {
        data: { email: account.email, password: account.password },
    });
    const { access_token } = await login.json();
    const response = await api.get(`${URLS.backend}/invoices`, {
        headers: { Authorization: `Bearer ${access_token}` },
    });
    return (await response.json()).total;
}

/** Puts an existing session into the browser, as if the user had signed in earlier. */
export async function useSession(page: Page, account: Account) {
    await page.goto("/login");
    await page.evaluate((acc) => {
        localStorage.setItem("token", acc.accessToken);
        localStorage.setItem("refresh_token", acc.refreshToken);
        localStorage.setItem("user", JSON.stringify(acc.user));
    }, account);
}

/** Fails a test if the page logs errors (e.g. Content-Security-Policy violations). */
export const test = base.extend<{ consoleErrors: string[] }>({
    consoleErrors: [
        async ({ page }, use) => {
            const errors: string[] = [];
            page.on("console", (message) => {
                if (message.type() !== "error") return;
                const text = message.text();
                // Failed API calls that the test provokes on purpose are logged by the browser.
                if (/Failed to load resource|net::ERR_FAILED/.test(text)) return;
                errors.push(text);
            });
            page.on("pageerror", (error) => errors.push(error.message));
            await use(errors);
            expect(errors, "console errors").toEqual([]);
        },
        { auto: true },
    ],
});

export { expect };
