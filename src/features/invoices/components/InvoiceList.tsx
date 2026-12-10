import dayjs from "dayjs";
import {
    CircleCheck,
    Download,
    Eye,
    FileDown,
    FileText,
    Loader2,
    MoreHorizontal,
    Trash2,
    Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate, formatDateTime, formatMonth } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types/api";

export type InvoiceAction = "preview" | "download" | "advice-preview" | "advice-download";

interface InvoiceListProps {
    invoices: Invoice[] | undefined;
    isLoading: boolean;
    isRefreshing: boolean;
    /** The invoice + action currently fetching fresh file links. */
    pending: { id: string; action: InvoiceAction } | null;
    onPreview(invoice: Invoice): void;
    onDownload(invoice: Invoice): void;
    onDelete(invoice: Invoice): void;
    onMarkPaid(invoice: Invoice): void;
    onMarkUnpaid(invoice: Invoice): void;
    onPreviewAdvice(invoice: Invoice): void;
    onDownloadAdvice(invoice: Invoice): void;
}

const SKELETON_ROWS = 5;
const HEAD = "h-10 text-xs font-medium uppercase tracking-wide text-muted-foreground";

export function InvoiceList(props: InvoiceListProps) {
    const { invoices, isLoading, isRefreshing } = props;
    const isEmpty = !isLoading && !invoices?.length;

    return (
        <div aria-busy={isLoading || isRefreshing}>
            {/* Desktop table */}
            <div className="hidden lg:block rounded-xl border bg-card overflow-hidden">
                <Table className={isRefreshing ? "opacity-60 transition-opacity" : undefined}>
                    <TableHeader className="bg-muted/40">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className={cn(HEAD, "pl-5")}>Invoice</TableHead>
                            <TableHead className={HEAD}>Client</TableHead>
                            <TableHead className={HEAD}>Period</TableHead>
                            <TableHead className={HEAD}>Due</TableHead>
                            <TableHead className={HEAD}>Status</TableHead>
                            <TableHead className={cn(HEAD, "text-right")}>Amount</TableHead>
                            <TableHead className="pr-5">
                                <span className="sr-only">Actions</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: SKELETON_ROWS }, (_, i) => (
                                <TableRow key={i}>
                                    <TableCell className="pl-5 py-4">
                                        <Skeleton className="h-4 w-10" />
                                        <Skeleton className="mt-2 h-3 w-24" />
                                    </TableCell>
                                    {[36, 28, 24, 16].map((width, cell) => (
                                        <TableCell key={cell}>
                                            <Skeleton
                                                className="h-4"
                                                style={{ width: width * 4 }}
                                            />
                                        </TableCell>
                                    ))}
                                    <TableCell>
                                        <Skeleton className="h-4 w-20 ml-auto" />
                                    </TableCell>
                                    <TableCell className="pr-5">
                                        <Skeleton className="h-8 w-44 ml-auto" />
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : isEmpty ? (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={7}>
                                    <EmptyState />
                                </TableCell>
                            </TableRow>
                        ) : (
                            invoices?.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell className="pl-5 py-3">
                                        <div className="font-medium">#{invoice.invoiceNumber}</div>
                                        <div className="text-xs text-muted-foreground">
                                            Issued {formatDate(invoice.issueDate)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="max-w-56">
                                        <div
                                            className="truncate font-medium"
                                            title={invoice.clientName}
                                        >
                                            {invoice.clientName}
                                        </div>
                                    </TableCell>
                                    <TableCell>{formatMonth(invoice.month)}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {formatDate(invoice.dueDate)}
                                    </TableCell>
                                    <TableCell>
                                        <PaymentStatus invoice={invoice} />
                                    </TableCell>
                                    <TableCell className="text-right font-semibold tabular-nums">
                                        {formatCurrency(invoice.amount, invoice.currency)}
                                    </TableCell>
                                    <TableCell className="pr-5">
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
                className={cn(
                    "lg:hidden space-y-3",
                    isRefreshing && "opacity-60 transition-opacity",
                )}
            >
                {isLoading ? (
                    Array.from({ length: SKELETON_ROWS }, (_, i) => (
                        <li key={i} className="rounded-xl border bg-card p-4 space-y-3">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-3 w-28" />
                            <Skeleton className="h-8 w-full" />
                        </li>
                    ))
                ) : isEmpty ? (
                    <li className="rounded-xl border bg-card">
                        <EmptyState />
                    </li>
                ) : (
                    invoices?.map((invoice) => (
                        <li key={invoice.id} className="rounded-xl border bg-card p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="truncate font-semibold">
                                        {invoice.clientName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        #{invoice.invoiceNumber} &middot;{" "}
                                        {formatMonth(invoice.month)}
                                    </div>
                                </div>
                                <div className="shrink-0 font-semibold tabular-nums">
                                    {formatCurrency(invoice.amount, invoice.currency)}
                                </div>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <PaymentStatus invoice={invoice} />
                                <div className="text-xs text-muted-foreground">
                                    Issued {formatDate(invoice.issueDate)} &middot; Due{" "}
                                    {formatDate(invoice.dueDate)}
                                </div>
                            </div>
                            <div className="mt-3 border-t pt-3">
                                <InvoiceActions invoice={invoice} {...props} />
                            </div>
                        </li>
                    ))
                )}
            </ul>
        </div>
    );
}

function EmptyState() {
    return (
        <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
            <FileText className="h-8 w-8 opacity-40" aria-hidden />
            <p className="text-sm">No invoices found.</p>
        </div>
    );
}

const BADGE =
    "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

/** Unpaid invoices past their due date (in the user's time zone) are overdue. */
function isOverdue(invoice: Invoice): boolean {
    return !invoice.paidAt && dayjs().isAfter(invoice.dueDate, "day");
}

function PaymentStatus({ invoice }: { invoice: Invoice }) {
    if (invoice.paidAt) {
        return (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                    className={cn(
                        BADGE,
                        "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400 dark:ring-emerald-400/25",
                    )}
                >
                    <CircleCheck className="h-3 w-3" aria-hidden />
                    Paid
                </span>
                {/* The exact time stays available on hover. */}
                <time
                    dateTime={invoice.paidAt}
                    title={`Paid ${formatDateTime(invoice.paidAt)}`}
                    className="text-xs text-muted-foreground whitespace-nowrap"
                >
                    {formatDate(invoice.paidAt)}
                </time>
            </div>
        );
    }
    if (isOverdue(invoice)) {
        return (
            <span
                className={cn(
                    BADGE,
                    "bg-red-500/10 text-red-700 ring-red-600/20 dark:text-red-400 dark:ring-red-400/25",
                )}
            >
                <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                Overdue
            </span>
        );
    }
    return (
        <span className={cn(BADGE, "bg-muted text-muted-foreground ring-border")}>
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" aria-hidden />
            Unpaid
        </span>
    );
}

function InvoiceActions({
    invoice,
    pending,
    onPreview,
    onDownload,
    onDelete,
    onMarkPaid,
    onMarkUnpaid,
    onPreviewAdvice,
    onDownloadAdvice,
}: InvoiceListProps & { invoice: Invoice }) {
    const busy = pending?.id === invoice.id ? pending.action : null;
    const label = `invoice #${invoice.invoiceNumber}`;
    const spinner = <Loader2 className="h-4 w-4 animate-spin" aria-hidden />;

    return (
        <div className="flex items-center justify-end gap-1">
            {!invoice.paidAt && (
                <Button
                    size="sm"
                    variant="outline"
                    className="mr-1 gap-1.5 max-lg:flex-1 lg:mr-2"
                    onClick={() => onMarkPaid(invoice)}
                    disabled={busy !== null}
                    aria-label={`Mark ${label} as paid`}
                >
                    <CircleCheck className="h-4 w-4" aria-hidden />
                    Mark paid
                </Button>
            )}
            <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => onPreview(invoice)}
                disabled={busy !== null}
                aria-label={`Preview ${label}`}
                title="Preview"
            >
                {busy === "preview" ? spinner : <Eye className="h-4 w-4" aria-hidden />}
            </Button>
            <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => onDownload(invoice)}
                disabled={busy !== null}
                aria-label={`Download ${label}`}
                title="Download"
            >
                {busy === "download" ? spinner : <Download className="h-4 w-4" aria-hidden />}
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        size="icon-sm"
                        variant="ghost"
                        disabled={busy !== null}
                        aria-label={`More actions for ${label}`}
                        title="More actions"
                    >
                        {busy?.startsWith("advice") ? (
                            spinner
                        ) : (
                            <MoreHorizontal className="h-4 w-4" aria-hidden />
                        )}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    {invoice.paymentAdvice && (
                        <>
                            <DropdownMenuItem onSelect={() => onPreviewAdvice(invoice)}>
                                <Eye className="mr-2 h-4 w-4" aria-hidden />
                                View payment advice
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => onDownloadAdvice(invoice)}>
                                <FileDown className="mr-2 h-4 w-4" aria-hidden />
                                Download payment advice
                            </DropdownMenuItem>
                        </>
                    )}
                    {invoice.paidAt && (
                        <>
                            <DropdownMenuItem onSelect={() => onMarkUnpaid(invoice)}>
                                <Undo2 className="mr-2 h-4 w-4" aria-hidden />
                                Mark as unpaid
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                        </>
                    )}
                    <DropdownMenuItem
                        onSelect={() => onDelete(invoice)}
                        className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950"
                    >
                        <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                        Delete invoice
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
