import { Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { PdfLinks } from "../pdf-links";

/** A file to show: an invoice PDF or a payment advice. */
export interface FilePreview {
    title: string;
    description: string;
    /** Accessible name of the embedded document. */
    frameTitle: string;
    links: PdfLinks;
}

interface InvoicePreviewDialogProps {
    preview: FilePreview | null;
    onClose(): void;
}

export function InvoicePreviewDialog({ preview, onClose }: InvoicePreviewDialogProps) {
    return (
        <Dialog open={preview !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-[95vw] sm:max-w-5xl h-[85vh] p-0 flex flex-col gap-0">
                {preview && (
                    <>
                        <DialogHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3 pr-12 text-left">
                            <div>
                                <DialogTitle>{preview.title}</DialogTitle>
                                <DialogDescription>{preview.description}</DialogDescription>
                            </div>
                            <div className="flex gap-2">
                                {/* Mobile browsers often show only the first page of an embedded PDF. */}
                                <Button variant="outline" size="sm" asChild>
                                    <a
                                        href={preview.links.previewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <ExternalLink className="h-4 w-4" aria-hidden />
                                        <span className="hidden sm:inline">Open in new tab</span>
                                    </a>
                                </Button>
                                <Button size="sm" asChild>
                                    <a href={preview.links.downloadUrl}>
                                        <Download className="h-4 w-4" aria-hidden />
                                        <span className="hidden sm:inline">Download</span>
                                    </a>
                                </Button>
                            </div>
                        </DialogHeader>
                        <iframe
                            src={preview.links.previewUrl}
                            className="w-full flex-1 rounded-b-lg"
                            title={preview.frameTitle}
                        />
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
