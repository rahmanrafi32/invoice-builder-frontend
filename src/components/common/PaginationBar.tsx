import { Button } from "@/components/ui/button";

interface PaginationBarProps {
    page: number;
    totalPages: number;
    onPageChange(page: number): void;
    disabled?: boolean;
}

export function PaginationBar({ page, totalPages, onPageChange, disabled }: PaginationBarProps) {
    if (totalPages <= 1) return null;

    return (
        <nav
            aria-label="Pagination"
            className="flex flex-col sm:flex-row justify-between sm:justify-end items-center gap-3 sm:gap-4"
        >
            <span className="text-xs sm:text-sm text-muted-foreground order-2 sm:order-1">
                Page {page} of {totalPages}
            </span>
            <div className="flex gap-2 order-1 sm:order-2">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={disabled || page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="text-xs sm:text-sm"
                >
                    Prev
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={disabled || page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="text-xs sm:text-sm"
                >
                    Next
                </Button>
            </div>
        </nav>
    );
}
