import { useId, type ComponentProps, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface TextFieldProps extends ComponentProps<typeof Input> {
    label: ReactNode;
    error?: string;
    hint?: ReactNode;
    containerClassName?: string;
}

/** Label + input + error message, wired up for screen readers (aria-invalid/-describedby). */
export function TextField({
    label,
    error,
    hint,
    id,
    containerClassName,
    ...inputProps
}: TextFieldProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;
    const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;

    return (
        <div className={cn("space-y-2", containerClassName)}>
            <Label htmlFor={inputId}>{label}</Label>
            <Input
                id={inputId}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                {...inputProps}
            />
            {hint && (
                <p id={hintId} className="text-xs text-muted-foreground">
                    {hint}
                </p>
            )}
            {error && (
                <p id={errorId} className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
