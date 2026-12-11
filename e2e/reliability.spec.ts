import {
    THIS_MONTH,
    countInvoices,
    createClientViaApi,
    expect,
    registerAccount,
    test,
    useSession,
} from "./support/fixtures";
import { ACCESS_TOKEN_TTL_SECONDS, URLS } from "./support/stack";

test("a lost response does not create a duplicate invoice when the user retries", async ({
    page,
    request,
}) => {
    const account = await registerAccount(request);
    await createClientViaApi(request, account, "Globex");
    await useSession(page, account);
    await page.goto("/");

    // The server creates the invoice, but the response never reaches the browser.
    let attempts = 0;
    await page.route(`${URLS.backend}/invoices`, async (route) => {
        if (route.request().method() !== "POST") return route.fallback();
        attempts++;
        if (attempts === 1) {
            await route.fetch();
            return route.abort("connectionreset");
        }
        return route.fallback();
    });

    await page.getByRole("button", { name: "Generate Invoice" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Select Client *" }).click();
    await page.getByRole("option", { name: "Globex" }).click();
    await dialog.getByRole("button", { name: "Month *" }).click();
    await page.getByRole("button", { name: THIS_MONTH }).click();
    await dialog.getByLabel("Amount *").fill("200");

    await dialog.getByRole("button", { name: "Generate PDF" }).click();
    await expect(page.getByText(/cannot reach the server/i)).toBeVisible();

    const retry = page.waitForResponse(
        (r) => r.url() === `${URLS.backend}/invoices` && r.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: "Generate PDF" }).click();
    const response = await retry;
    expect(response.status()).toBe(201);
    expect(response.headers()["idempotent-replayed"]).toBe("true");
    await expect(page.getByText(/Invoice #1 generated successfully/)).toBeVisible();

    expect(await countInvoices(request, account)).toBe(1);
});

test("an expired access token is renewed once, even for parallel requests", async ({
    page,
    request,
}) => {
    const account = await registerAccount(request);
    await createClientViaApi(request, account, "Initech");
    await useSession(page, account);
    await page.goto("/");
    await expect(page.getByText("No invoices found.").first()).toBeVisible();

    await page.waitForTimeout((ACCESS_TOKEN_TTL_SECONDS + 1) * 1000);

    const refreshes: number[] = [];
    page.on("response", (r) => {
        if (r.url().endsWith("/auth/refresh")) refreshes.push(r.status());
    });
    // The dashboard loads invoices and clients in parallel: both get a 401 first.
    await page.reload();
    await expect(page.getByText("No invoices found.").first()).toBeVisible();
    await page.getByRole("combobox", { name: "Client" }).click();
    await expect(page.getByRole("option", { name: "Initech" })).toBeVisible();

    expect(refreshes).toEqual([200]);
    await expect(page).toHaveURL(`${URLS.frontend}/`);
});

test("a revoked session sends the user to the login page and back after signing in", async ({
    page,
    request,
}) => {
    const account = await registerAccount(request);
    await useSession(page, account);
    await page.goto("/clients");
    await expect(page.getByRole("heading", { name: "Clients", exact: true })).toBeVisible();

    // Signed out elsewhere: the refresh token is revoked and the access token has expired.
    await request.post(`${URLS.backend}/auth/logout`, {
        headers: { Authorization: `Bearer ${account.accessToken}` },
    });
    await page.evaluate(() => localStorage.setItem("token", "expired"));
    await page.reload();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(/you have been signed out/i)).toBeVisible();

    await page.getByLabel("Email Address").fill(account.email);
    await page.getByLabel("Password").fill(account.password);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(`${URLS.frontend}/clients`);
});

test("signing out clears all data: the next user only sees their own", async ({
    page,
    request,
}) => {
    const first = await registerAccount(request, "First User");
    await createClientViaApi(request, first, "Secret Client");
    const second = await registerAccount(request, "Second User");

    await useSession(page, first);
    await page.goto("/clients");
    await expect(page.getByRole("heading", { name: "Secret Client" })).toBeVisible();

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("menuitem", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();

    await page.getByLabel("Email Address").fill(second.email);
    await page.getByLabel("Password").fill(second.password);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(`${URLS.frontend}/`);
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("menuitem", { name: "Manage Clients" }).click();

    await expect(page.getByRole("heading", { name: "No Clients Yet" })).toBeVisible();
    await expect(page.getByText("Secret Client")).toHaveCount(0);
});

test("profile changes are saved and shown in the navigation", async ({ page, request }) => {
    const account = await registerAccount(request, "Old Name");
    await useSession(page, account);
    await page.goto("/profile");

    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Full Name *").fill("New Name");
    await page.getByLabel("SWIFT Code").fill("TESTUS33");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByText("Profile updated successfully!")).toBeVisible();

    await page.reload();
    await expect(page.getByText("TESTUS33")).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("menu")).toContainText("New Name");
});
