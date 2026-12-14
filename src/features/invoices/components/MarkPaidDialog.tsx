import { useId, useState } from "react";
import dayjs from "dayjs";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMonth } from "@/lib/format";
import type { Invoice } from "@/types/api";
import { PAYMENT_ADVICE_ACCEPT, validatePaymentAdvice } from "../payment-advice";

interface MarkPaidDialogProps {
    invoice: Invoice | null;
    isSaving: boolean;
    /** `paidAt` is the chosen payment date, `YYYY-MM-DD`. */
    onConfirm(invoice: Invoice, paidAt: string, paymentAdvice?: File): void;
    onClose(): void;
}

export function MarkPaidDialog({ invoice, isSaving, onConfirm, onClose }: MarkPaidDialogProps) {
    return (
        <Dialog open={invoice !== null} onOpenChange={(open) => !open && !isSaving && onClose()}>
            <DialogContent className="max-w-[90vw] sm:max-w-lg">
                {/* Keyed by invoice: each opening starts at today's date, without a file. */}
                {invoice && (
                    <MarkPaidForm
                        key={invoice.id}
                        invoice={invoice}
                        isSaving={isSaving}
                        onConfirm={onConfirm}
                        onClose={onClose}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function MarkPaidForm({
    invoice,
    isSaving,
    onConfirm,
    onClose,
}: MarkPaidDialogProps & { invoice: Invoice }) {
    const inputId = useId();
    const dateId = useId();
    // Today in the user's time zone; a payment cannot be dated in the future.
    const [today] = useState(() => dayjs().format("YYYY-MM-DD"));
    const [paidAt, setPaidAt] = useState(today);
    const dateError = !paidAt
        ? "Choose the payment date."
        : paidAt > today
          ? "The payment date cannot be in the future."
          : null;
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    // Changing the key empties the file input.
    const [inputKey, setInputKey] = useState(0);

    const choose = (chosen: File | undefined) => {
        setFile(chosen ?? null);
        setError(chosen ? validatePaymentAdvice(chosen) : null);
    };
    const clear = () => {
        choose(undefined);
        setInputKey((k) => k + 1);
    };

    return (
        <form
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                if (!error && !dateError) onConfirm(invoice, paidAt, file ?? undefined);
            }}
        >
            <DialogHeader>
                <DialogTitle>Mark invoice #{invoice.invoiceNumber} as paid?</DialogTitle>
                <DialogDescription>
                    {invoice.clientName} &middot; {formatMonth(invoice.month)}
                </DialogDescription>
            </DialogHeader>

            <div className="grid gap-2">
                <Label htmlFor={dateId}>Payment date</Label>
                <Input
                    id={dateId}
                    type="date"
                    value={paidAt}
                    max={today}
                    required
                    disabled={isSaving}
                    aria-invalid={dateError !== null}
                    aria-describedby={dateError ? `${dateId}-error` : undefined}
                    onChange={(event) => setPaidAt(event.target.value)}
                />
                {dateError && (
                    <p id={`${dateId}-error`} className="text-xs text-destructive" role="alert">
                        {dateError}
                    </p>
                )}
            </div>

            <div className="grid gap-2">
                <Label htmlFor={inputId}>Upload the payment advice? (optional)</Label>
                <div className="flex gap-2">
                    <Input
                        key={inputKey}
                        id={inputId}
                        type="file"
                        accept={PAYMENT_ADVICE_ACCEPT}
                        disabled={isSaving}
                        aria-invalid={error !== null}
                        aria-describedby={`${inputId}-hint`}
                        onChange={(event) => choose(event.target.files?.[0])}
                    />
                    {file && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={clear}
                            disabled={isSaving}
                            aria-label="Remove file"
                        >
                            <X className="h-4 w-4" aria-hidden />
                        </Button>
                    )}
                </div>
                <p
                    id={`${inputId}-hint`}
                    className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}
                    role={error ? "alert" : undefined}
                >
                    {error ?? "PDF, JPEG, PNG or WebP, up to 10 MB."}
                </p>
            </div>

            <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isSaving || error !== null || dateError !== null}>
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    {file ? "Upload and mark as paid" : "Mark as paid"}
                </Button>
            </DialogFooter>
        </form>
    );
}
