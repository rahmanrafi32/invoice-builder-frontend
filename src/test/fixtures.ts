import type { AuthResponse, Client, Invoice, Paginated, User } from "@/types/api";

export const user: User = {
    id: "8f14e45f-ceea-4a7e-9f1c-2b3c4d5e6f70",
    email: "jane@example.com",
    name: "Jane Doe",
    senderName: "Jane Doe Studio",
    senderEmail: "billing@example.com",
    senderPhone: "+1 555 0100",
    senderAddress: "1 Main St",
    senderCity: "Springfield",
    senderCountry: "USA",
    senderTaxId: null,
    bankName: "First Bank",
    accountNumber: "123456789",
    accountHolderName: "Jane Doe",
    routingCode: null,
    swiftCode: null,
    branchName: "Main",
    invoicePrefix: "INV",
    defaultCurrency: "USD",
    defaultPaymentTermsDays: 7,
    isActive: true,
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2025-01-01T00:00:00.000Z",
};

export const authResponse = (overrides: Partial<AuthResponse> = {}): AuthResponse => ({
    access_token: "access-1",
    refresh_token: "refresh-1",
    expires_in: "15m",
    token_type: "Bearer",
    user,
    ...overrides,
});

export const client: Client = {
    id: "6b86b273-ff34-4ce1-9b6d-c4f1f8f1a8b2",
    name: "Acme Corp",
    email: "ap@acme.test",
    phone: "+1 555 0199",
    address: "42 Industrial Way",
    city: "Metropolis",
    country: "USA",
    taxId: null,
    website: null,
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2025-01-01T00:00:00.000Z",
};

export const invoice = (overrides: Partial<Invoice> = {}): Invoice => ({
    id: "d4735e3a-265e-4eee-a1e5-7d1d3b8c9f01",
    invoiceNumber: 1,
    month: "2025-04",
    issueDate: "2025-04-30",
    dueDate: "2025-05-07",
    amount: 1000,
    currency: "USD",
    taxPercentage: null,
    taxAmount: 0,
    totalAmount: 1000,
    notes: null,
    clientId: client.id,
    clientName: client.name,
    pdfPreviewUrl: "https://api.cloudinary.com/v1_1/demo/raw/download?inline",
    pdfDownloadUrl: "https://api.cloudinary.com/v1_1/demo/raw/download?attachment=true",
    pdfUrlExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    paidAt: null,
    paymentAdvice: null,
    createdAt: "2025-04-30T00:00:00.000Z",
    updatedAt: "2025-04-30T00:00:00.000Z",
    ...overrides,
});

export const page = <T>(data: T[], overrides: Partial<Paginated<T>> = {}): Paginated<T> => ({
    data,
    total: data.length,
    page: 1,
    limit: 10,
    totalPages: Math.max(1, Math.ceil(data.length / 10)),
    ...overrides,
});
