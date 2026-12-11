export interface InvoiceListParams {
    page: number;
    limit: number;
    clientId?: string;
    /** `YYYY-MM` */
    month?: string;
}

export const invoiceKeys = {
    all: ["invoices"] as const,
    lists: () => [...invoiceKeys.all, "list"] as const,
    list: (params: InvoiceListParams) => [...invoiceKeys.lists(), params] as const,
    detail: (id: string) => [...invoiceKeys.all, "detail", id] as const,
};
