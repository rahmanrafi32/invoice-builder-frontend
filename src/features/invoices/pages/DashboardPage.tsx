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
import { useDeleteInvoice, useInvoices, useMarkPaid, useMarkUnpaid } from "../api";
import { getPdfLinks } from "../pdf-links";
import { InvoiceFilters, type InvoiceFilterValues } from "../components/InvoiceFilters";
import { InvoiceList, type InvoiceAction } from "../components/InvoiceList";
import { InvoicePreviewDialog, type FilePreview } from "../components/InvoicePreviewDialog";
import { DeleteInvoiceDialog } from "../components/DeleteInvoiceDialog";
import { MarkPaidDialog } from "../components/MarkPaidDialog";
import { MarkUnpaidDialog } from "../components/MarkUnpaidDialog";
import { formatMonth } from "@/lib/format";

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
    const markPaid = useMarkPaid();
    const markUnpaid = useMarkUnpaid();

    const [pending, setPending] = useState<{ id: string; action: InvoiceAction } | null>(null);
    const [preview, setPreview] = useState<FilePreview | null>(null);
    const [toDelete, setToDelete] = useState<Invoice | null>(null);
    const [toMarkPaid, setToMarkPaid] = useState<Invoice | null>(null);
    const [toMarkUnpaid, setToMarkUnpaid] = useState<Invoice | null>(null);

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
        const isAdvice = action === "advice-preview" || action === "advice-download";
        setPending({ id: invoice.id, action });
        try {
            const links = await getPdfLinks(
                queryClient,
                invoice,
                isAdvice ? "paymentAdvice" : "invoice",
            );
            if (action === "preview") {
                setPreview({
                    title: `Invoice #${invoice.invoiceNumber}`,
                    description: invoice.clientName,
                    frameTitle: `Invoice #${invoice.invoiceNumber} PDF`,
                    links,
                });
            } else if (action === "advice-preview") {
                setPreview({
                    title: `Payment advice · Invoice #${invoice.invoiceNumber}`,
                    description: `${invoice.clientName} · ${formatMonth(invoice.month)}`,
                    frameTitle: `Payment advice for invoice #${invoice.invoiceNumber}`,
                    links,
                });
            } else {
                // The link is served as an attachment: the browser downloads it and stays here.
                window.location.assign(links.downloadUrl);
            }
        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    isAdvice ? "Could not open the payment advice" : "Could not open the PDF",
                ),
            );
        } finally {
            setPending(null);
        }
    };

    const confirmMarkPaid = (invoice: Invoice, paidAt: string, paymentAdvice?: File) =>
        markPaid.mutate(
            { id: invoice.id, paidAt, paymentAdvice },
            {
                onSuccess: () => {
                    toast.success(`Invoice #${invoice.invoiceNumber} marked as paid`);
                    setToMarkPaid(null);
                },
            },
        );

    const confirmMarkUnpaid = (invoice: Invoice) =>
        markUnpaid.mutate(invoice.id, {
            onSuccess: () => {
                toast.success(`Invoice #${invoice.invoiceNumber} marked as unpaid`);
                setToMarkUnpaid(null);
            },
        });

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
                        onMarkPaid={setToMarkPaid}
                        onMarkUnpaid={setToMarkUnpaid}
                        onPreviewAdvice={(invoice) => void withLinks(invoice, "advice-preview")}
                        onDownloadAdvice={(invoice) => void withLinks(invoice, "advice-download")}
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
            <MarkPaidDialog
                invoice={toMarkPaid}
                isSaving={markPaid.isPending}
                onConfirm={confirmMarkPaid}
                onClose={() => setToMarkPaid(null)}
            />
            <MarkUnpaidDialog
                invoice={toMarkUnpaid}
                isSaving={markUnpaid.isPending}
                onConfirm={confirmMarkUnpaid}
                onClose={() => setToMarkUnpaid(null)}
            />
        </div>
    );
}
