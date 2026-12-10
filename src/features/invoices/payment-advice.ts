/** Must match the API's limits (see the backend's payment-advice.ts). */
export const PAYMENT_ADVICE_MAX_BYTES = 10 * 1024 * 1024;
export const PAYMENT_ADVICE_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

const ACCEPTED_TYPES = new Set(PAYMENT_ADVICE_ACCEPT.split(","));

/** Checks a chosen file before uploading; the API checks its content again. */
export function validatePaymentAdvice(file: File): string | null {
    if (!ACCEPTED_TYPES.has(file.type)) return "Choose a PDF, JPEG, PNG or WebP file.";
    if (file.size > PAYMENT_ADVICE_MAX_BYTES) return "The file must be 10 MB or smaller.";
    if (file.size === 0) return "The file is empty.";
    return null;
}
