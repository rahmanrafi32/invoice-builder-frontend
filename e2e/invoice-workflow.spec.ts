import { PASSWORD, THIS_MONTH, expect, test, uniqueEmail } from "./support/fixtures";
import { URLS } from "./support/stack";

test("register, add a client, generate, preview, download, filter and delete an invoice", async ({
    page,
}) => {
    const email = uniqueEmail("owner");

    // --- Registration (4 steps) ---
    await page.goto("/register");
    await page.getByLabel("Email Address *").fill(email);
    await page.getByLabel("Full Name *").fill("Jane Owner");
    await page.getByLabel("Password *", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Confirm Password *").fill(PASSWORD);
    await page.getByRole("button", { name: "Next" }).click();

    await page.getByLabel("Business Phone *").fill("+1 555 0100");
    await page.getByLabel("Address *").fill("1 Main Street");
    await page.getByLabel("City *").fill("Springfield");
    await page.getByLabel("Country *").fill("USA");
    await page.getByRole("button", { name: "Next" }).click();

    await page.getByLabel("Bank Name *").fill("First Bank");
    await page.getByLabel("Branch Name *").fill("Main");
    await page.getByLabel("Account Number *").fill("987654321");
    await page.getByLabel("Account Holder Name *").fill("Jane Owner");
    await page.getByRole("button", { name: "Next" }).click();

    await page.getByRole("button", { name: "Create Account" }).click();
    await expect(page).toHaveURL(`${URLS.frontend}/`);
    await expect(page.getByText("No invoices found.").first()).toBeVisible();

    // --- Client ---
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("menuitem", { name: "Manage Clients" }).click();
    await page.getByRole("button", { name: "Create Your First Client" }).click();
    const clientDialog = page.getByRole("dialog");
    await clientDialog.getByLabel("Client Name *").fill("Acme Corp");
    await clientDialog.getByLabel("Email *").fill("ap@acme.test");
    await clientDialog.getByLabel("Phone *").fill("+1 555 0199");
    await clientDialog.getByLabel("Address *").fill("42 Industrial Way");
    await clientDialog.getByLabel("City *").fill("Metropolis");
    await clientDialog.getByLabel("Country *").fill("USA");
    await clientDialog.getByRole("button", { name: "Save Client" }).click();
    await expect(page.getByRole("heading", { name: "Acme Corp" })).toBeVisible();

    // --- Invoice ---
    await page.getByRole("link", { name: "Invoice Builder" }).click();
    await page.getByRole("button", { name: "Generate Invoice" }).click();
    const invoiceDialog = page.getByRole("dialog");
    await invoiceDialog.getByRole("combobox", { name: "Select Client *" }).click();
    await page.getByRole("option", { name: "Acme Corp" }).click();
    await invoiceDialog.getByRole("button", { name: "Month *" }).click();
    await page.getByRole("button", { name: THIS_MONTH }).click();
    await invoiceDialog.getByLabel("Amount *").fill("1500.50");

    const created = page.waitForResponse(
        (r) => r.url() === `${URLS.backend}/invoices` && r.request().method() === "POST",
    );
    await invoiceDialog.getByRole("button", { name: "Generate PDF" }).click();
    const createResponse = await created;
    expect(createResponse.status()).toBe(201);
    expect(createResponse.request().headers()["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/);
    await expect(page.getByText(/Invoice #1 generated successfully/)).toBeVisible();
    await expect(invoiceDialog).toBeHidden();

    const row = page.getByRole("row", { name: /Acme Corp/ });
    await expect(row).toContainText("$1,500.50");
    await expect(row).toContainText(THIS_MONTH);

    // --- Preview: the signed link loads the PDF inside the dialog (allowed by the CSP) ---
    const pdfResponse = page.waitForResponse((r) => r.url().includes("/raw/download"));
    await row.getByRole("button", { name: "Preview invoice #1" }).click();
    const preview = await pdfResponse;
    expect(preview.status()).toBe(200);
    expect(preview.headers()["content-type"]).toBe("application/pdf");
    const frame = page.getByRole("dialog").getByTitle("Invoice #1 PDF");
    await expect(frame).toBeVisible();
    const pdf = await page.request.get((await frame.getAttribute("src"))!);
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
    await page.getByRole("dialog").getByRole("button", { name: "Close" }).first().click();
    await expect(page.getByRole("dialog")).toBeHidden();

    // --- Download ---
    const download = page.waitForEvent("download");
    await row.getByRole("button", { name: "Download invoice #1" }).click();
    expect((await download).suggestedFilename()).toBe("file.pdf");
    await expect(page).toHaveURL(`${URLS.frontend}/`); // the page stays where it was

    // --- Filters are kept in the URL ---
    await page.getByRole("combobox", { name: "Year" }).click();
    await page.getByRole("option", { name: String(new Date().getFullYear() - 1) }).click();
    await page.getByRole("combobox", { name: "Month" }).click();
    await page.getByRole("option", { name: "January" }).click();
    await expect(page).toHaveURL(/month=\d{4}-01/);
    await expect(page.getByText("No invoices found.").first()).toBeVisible();
    await page.reload();
    await expect(page.getByText("Filtered by:")).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(row).toBeVisible();

    // --- Delete ---
    await row.getByRole("button", { name: "More actions for invoice #1" }).click();
    await page.getByRole("menuitem", { name: "Delete invoice" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Confirm Delete" }).click();
    await expect(page.getByText("Invoice deleted")).toBeVisible();
    await expect(page.getByText("No invoices found.").first()).toBeVisible();
});
