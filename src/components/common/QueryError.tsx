import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/errors";

interface QueryErrorProps {
    error: unknown;
    title?: string;
    onRetry?: () => void;
}

/** Inline error state for data that failed to load. */
export function QueryError({ error, title = "Could not load data", onRetry }: QueryErrorProps) {
    return (
        <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
            <AlertCircle className="h-6 w-6 text-destructive" aria-hidden />
            <div className="space-y-1">
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
            </div>
            {onRetry && (
                <Button variant="outline" size="sm" onClick={onRetry}>
                    Try again
                </Button>
            )}
        </div>
    );
}
