import dayjs from "dayjs";

// Same locale as the generated PDFs, so amounts look identical in the app and on the invoice.
const LOCALE = "en-US";
const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatCurrency(amount: number, currency: string): string {
    let formatter = currencyFormatters.get(currency);
    if (!formatter) {
        try {
            formatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency });
        } catch {
            // Unknown currency code: show it as text instead of crashing the page.
            return `${currency} ${amount.toFixed(2)}`;
        }
        currencyFormatters.set(currency, formatter);
    }
    return formatter.format(amount);
}

/** `2025-04` -> `April 2025` */
export function formatMonth(month: string): string {
    return dayjs(`${month}-01`).format("MMMM YYYY");
}

/** `2025-04-30` -> `Apr 30, 2025` */
export function formatDate(date: string): string {
    return dayjs(date).format("MMM DD, YYYY");
}

/** ISO timestamp -> `Dec 10, 2026, 3:42 PM` (local time) */
export function formatDateTime(timestamp: string): string {
    return dayjs(timestamp).format("MMM D, YYYY, h:mm A");
}

let currencyOptions: { code: string; label: string }[] | undefined;

/** Every ISO 4217 currency the browser knows, e.g. `{ code: "EUR", label: "EUR - Euro" }`. */
export function getCurrencyOptions(): { code: string; label: string }[] {
    if (!currencyOptions) {
        const names = new Intl.DisplayNames([LOCALE], { type: "currency" });
        currencyOptions = Intl.supportedValuesOf("currency").map((code) => ({
            code,
            label: `${code} - ${names.of(code) ?? code}`,
        }));
    }
    return currencyOptions;
}
