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

interface DeleteInvoiceDialogProps {
    invoice: Invoice | null;
    isDeleting: boolean;
    onConfirm(invoice: Invoice): void;
    onClose(): void;
}

export function DeleteInvoiceDialog({
    invoice,
    isDeleting,
    onConfirm,
    onClose,
}: DeleteInvoiceDialogProps) {
    return (
        <AlertDialog
            open={invoice !== null}
            onOpenChange={(open) => !open && !isDeleting && onClose()}
        >
            <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete invoice #{invoice?.invoiceNumber}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        The invoice and its PDF will be permanently deleted. This action cannot be
                        undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                    {/* A plain button: the dialog stays open until the deletion has finished. */}
                    <Button
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={() => invoice && onConfirm(invoice)}
                    >
                        {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                        Confirm Delete
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
