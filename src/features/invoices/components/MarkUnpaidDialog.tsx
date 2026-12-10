import { Loader2 } from "lucide-react";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { Invoice } from "@/types/api";

interface MarkUnpaidDialogProps {
    invoice: Invoice | null;
    isSaving: boolean;
    onConfirm(invoice: Invoice): void;
    onClose(): void;
}

export function MarkUnpaidDialog({ invoice, isSaving, onConfirm, onClose }: MarkUnpaidDialogProps) {
    return (
        <AlertDialog
            open={invoice !== null}
            onOpenChange={(open) => !open && !isSaving && onClose()}
        >
            <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Mark invoice #{invoice?.invoiceNumber} as unpaid?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        The payment date will be cleared
                        {invoice?.paymentAdvice && " and the uploaded payment advice deleted"}. This
                        action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isSaving}>Cancel</AlertDialogCancel>
                    {/* A plain button: the dialog stays open until the change has finished. */}
                    <Button
                        variant="destructive"
                        disabled={isSaving}
                        onClick={() => invoice && onConfirm(invoice)}
                    >
                        {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                        Mark as unpaid
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
