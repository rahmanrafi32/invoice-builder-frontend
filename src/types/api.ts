/** Shapes returned by the invoice-builder API. */

export interface User {
    id: string;
    email: string;
    name: string;
    senderName: string;
    senderEmail: string;
    senderPhone: string | null;
    senderAddress: string;
    senderCity: string | null;
    senderCountry: string | null;
    senderTaxId: string | null;
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
    routingCode: string | null;
    swiftCode: string | null;
    branchName: string | null;
    invoicePrefix: string;
    defaultCurrency: string;
    defaultPaymentTermsDays: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface AuthResponse {
    access_token: string;
    refresh_token: string;
    expires_in: string;
    token_type: "Bearer";
    user: User;
}

export interface Client {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    address: string;
    city: string | null;
    country: string | null;
    taxId: string | null;
    website: string | null;
    createdAt: string;
    updatedAt: string;
}

/** Signed links to a private file; they stop working at `expiresAt`. */
export interface FileLinks {
    previewUrl: string;
    downloadUrl: string;
    /** `null` for links that never expire. */
    expiresAt: string | null;
}

export interface Invoice {
    id: string;
    invoiceNumber: number;
    /** Billing month, `YYYY-MM`. */
    month: string;
    issueDate: string;
    dueDate: string;
    amount: number;
    currency: string;
    taxPercentage: number | null;
    taxAmount: number;
    totalAmount: number;
    notes: string | null;
    clientId: string;
    clientName: string;
    pdfPreviewUrl: string | null;
    pdfDownloadUrl: string | null;
    /** When the signed PDF links stop working; `null` for links that never expire. */
    pdfUrlExpiresAt: string | null;
    /** Date the invoice was paid, `YYYY-MM-DD`; `null` while unpaid. */
    paidAt: string | null;
    /** The payment advice uploaded when marking it paid (optional). */
    paymentAdvice: FileLinks | null;
    createdAt: string;
    updatedAt: string;
}

export interface Paginated<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

/** Error body produced by the API's exception filter. */
export interface ApiErrorBody {
    statusCode: number;
    message: string | string[];
    error: string;
}
