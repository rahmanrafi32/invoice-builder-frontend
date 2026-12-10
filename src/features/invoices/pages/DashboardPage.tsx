import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PaginationBar } from "@/components/common/PaginationBar";
import { QueryError } from "@/components/common/QueryError";
import { getErrorMessage } from "@/lib/errors";
import { readPage, withParams } from "@/lib/search-params";
import type { Invoice } from "@/types/api";
import { useClientOptions } from "@/features/clients/api";
import { useDeleteInvoice, useInvoices } from "../api";
import { getPdfLinks, type PdfLinks } from "../pdf-links";
import { InvoiceFilters, type InvoiceFilterValues } from "../components/InvoiceFilters";
import { InvoiceList, type InvoiceAction } from "../components/InvoiceList";
import { InvoicePreviewDialog } from "../components/InvoicePreviewDialog";
import { DeleteInvoiceDialog } from "../components/DeleteInvoiceDialog";

const PAGE_SIZE = 10;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function DashboardPage() {
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();

    // Filters live in the URL: shareable, bookmarkable and kept on back/forward.
    const page = readPage(searchParams);
    const month = searchParams.get("month") ?? "";
    const clientId = searchParams.get("clientId") ?? "";
    const filters: InvoiceFilterValues = {
        month: MONTH_PATTERN.test(month) ? month : "",
        clientId: UUID_PATTERN.test(clientId) ? clientId : "",
    };

    const clients = useClientOptions();
    const invoices = useInvoices({ page, limit: PAGE_SIZE, ...filters });
    const deleteInvoice = useDeleteInvoice();

    const [pending, setPending] = useState<{ id: string; action: InvoiceAction } | null>(null);
    const [preview, setPreview] = useState<{ invoice: Invoice; links: PdfLinks } | null>(null);
    const [toDelete, setToDelete] = useState<Invoice | null>(null);

    // After deleting the last invoice of the last page, show the new last page.
    const totalPages = invoices.data?.totalPages ?? 1;
    useEffect(() => {
        if (invoices.data && page > Math.max(1, totalPages)) {
            setSearchParams((prev) => withParams(prev, { page: Math.max(1, totalPages) }), {
                replace: true,
            });
        }
    }, [invoices.data, page, totalPages, setSearchParams]);

    const withLinks = async (invoice: Invoice, action: InvoiceAction) => {
        setPending({ id: invoice.id, action });
        try {
            const links = await getPdfLinks(queryClient, invoice);
            if (action === "preview") {
                setPreview({ invoice, links });
            } else {
                // The link is served as an attachment: the browser downloads it and stays here.
                window.location.assign(links.downloadUrl);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Could not open the PDF"));
        } finally {
            setPending(null);
        }
    };

    const confirmDelete = (invoice: Invoice) =>
        deleteInvoice.mutate(invoice.id, {
            onSuccess: () => {
                toast.success("Invoice deleted");
                setToDelete(null);
            },
        });

    return (
        <div className="mx-auto max-w-6xl px-6 py-10">
            <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">
                <h1 className="sr-only">Invoices</h1>

                <InvoiceFilters
                    value={filters}
                    onChange={(next) =>
                        setSearchParams((prev) => withParams(prev, { ...next, page: null }))
                    }
                    clients={clients.data ?? []}
                    clientsLoading={clients.isPending}
                />

                {invoices.isError && !invoices.data ? (
                    <QueryError
                        error={invoices.error}
                        title="Could not load invoices"
                        onRetry={() => void invoices.refetch()}
                    />
                ) : (
                    <InvoiceList
                        invoices={invoices.data?.data}
                        isLoading={invoices.isPending}
                        isRefreshing={invoices.isPlaceholderData}
                        pending={pending}
                        onPreview={(invoice) => void withLinks(invoice, "preview")}
                        onDownload={(invoice) => void withLinks(invoice, "download")}
                        onDelete={setToDelete}
                    />
                )}

                <PaginationBar
                    page={page}
                    totalPages={totalPages}
                    disabled={invoices.isFetching}
                    onPageChange={(next) =>
                        setSearchParams((prev) => withParams(prev, { page: next }))
                    }
                />
            </div>

            <InvoicePreviewDialog preview={preview} onClose={() => setPreview(null)} />
            <DeleteInvoiceDialog
                invoice={toDelete}
                isDeleting={deleteInvoice.isPending}
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </div>
    );
}
