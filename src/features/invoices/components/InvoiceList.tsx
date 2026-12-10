import { Download, Eye, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate, formatMonth } from "@/lib/format";
import type { Invoice } from "@/types/api";

export type InvoiceAction = "preview" | "download";

interface InvoiceListProps {
    invoices: Invoice[] | undefined;
    isLoading: boolean;
    isRefreshing: boolean;
    /** The invoice + action currently fetching fresh PDF links. */
    pending: { id: string; action: InvoiceAction } | null;
    onPreview(invoice: Invoice): void;
    onDownload(invoice: Invoice): void;
    onDelete(invoice: Invoice): void;
}

const SKELETON_ROWS = 5;

export function InvoiceList(props: InvoiceListProps) {
    const { invoices, isLoading, isRefreshing } = props;
    const isEmpty = !isLoading && !invoices?.length;

    return (
        <div aria-busy={isLoading || isRefreshing}>
            {/* Desktop table */}
            <div className="hidden lg:block rounded-xl border overflow-hidden">
                <Table className={isRefreshing ? "opacity-60 transition-opacity" : undefined}>
                    <TableHeader>
                        <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>Client</TableHead>
                            <TableHead>Month</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Issue Date</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: SKELETON_ROWS }, (_, i) => (
                                <TableRow key={i}>
                                    {[16, 32, 24, 20, 24, 24].map((width, cell) => (
                                        <TableCell key={cell}>
                                            <Skeleton
                                                className="h-4"
                                                style={{ width: width * 4 }}
                                            />
                                        </TableCell>
                                    ))}
                                    <TableCell className="text-right">
                                        <Skeleton className="h-8 w-64 ml-auto" />
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : isEmpty ? (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    className="text-center py-10 text-muted-foreground"
                                >
                                    No invoices found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            invoices?.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell>{invoice.invoiceNumber}</TableCell>
                                    <TableCell>{invoice.clientName}</TableCell>
                                    <TableCell>{formatMonth(invoice.month)}</TableCell>
                                    <TableCell>
                                        {formatCurrency(invoice.amount, invoice.currency)}
                                    </TableCell>
                                    <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                                    <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                                    <TableCell className="text-right">
                                        <InvoiceActions invoice={invoice} {...props} />
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Mobile / tablet cards */}
            <ul
                className={`lg:hidden space-y-3 sm:space-y-4 ${isRefreshing ? "opacity-60 transition-opacity" : ""}`}
            >
                {isLoading ? (
                    Array.from({ length: SKELETON_ROWS }, (_, i) => (
                        <li key={i} className="rounded-lg border bg-card p-4 space-y-3">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-8 w-full" />
                        </li>
                    ))
                ) : isEmpty ? (
                    <li className="text-center py-10 text-muted-foreground text-sm">
                        No invoices found.
                    </li>
                ) : (
                    invoices?.map((invoice) => (
                        <li key={invoice.id} className="rounded-lg border bg-card p-4 space-y-3">
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Invoice #{invoice.invoiceNumber}
                                    </div>
                                    <div className="font-semibold text-sm sm:text-base">
                                        {invoice.clientName}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-xs text-muted-foreground">
                                        {formatMonth(invoice.month)}
                                    </div>
                                    <div className="font-semibold text-sm sm:text-base">
                                        {formatCurrency(invoice.amount, invoice.currency)}
                                    </div>
                                </div>
                            </div>
                            <dl className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                                <div>
                                    <dt className="text-muted-foreground">Issue Date</dt>
                                    <dd>{formatDate(invoice.issueDate)}</dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">Due Date</dt>
                                    <dd>{formatDate(invoice.dueDate)}</dd>
                                </div>
                            </dl>
                            <InvoiceActions invoice={invoice} {...props} compact />
                        </li>
                    ))
                )}
            </ul>
        </div>
    );
}

function InvoiceActions({
    invoice,
    pending,
    onPreview,
    onDownload,
    onDelete,
    compact,
}: InvoiceListProps & { invoice: Invoice; compact?: boolean }) {
    const busy = pending?.id === invoice.id ? pending.action : null;
    const label = `invoice #${invoice.invoiceNumber}`;
    const size = compact ? "flex-1 min-w-25 gap-1 text-xs sm:text-sm" : "gap-1";

    return (
        <div className={compact ? "flex flex-wrap gap-2 pt-2" : "inline-flex gap-2"}>
            <Button
                size="sm"
                variant="outline"
                className={size}
                onClick={() => onPreview(invoice)}
                disabled={busy !== null}
                aria-label={`Preview ${label}`}
            >
                {busy === "preview" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                    <Eye className="h-4 w-4" aria-hidden />
                )}
                Preview
            </Button>
            <Button
                size="sm"
                className={size}
                onClick={() => onDownload(invoice)}
                disabled={busy !== null}
                aria-label={`Download ${label}`}
            >
                {busy === "download" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                    <Download className="h-4 w-4" aria-hidden />
                )}
                Download
            </Button>
            <Button
                size="sm"
                variant="destructive"
                className={compact ? "w-full sm:w-auto gap-1 text-xs sm:text-sm" : "gap-1"}
                onClick={() => onDelete(invoice)}
                aria-label={`Delete ${label}`}
            >
                <Trash2 className="h-4 w-4" aria-hidden />
                Delete
            </Button>
        </div>
    );
}
