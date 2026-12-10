import type { ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { TextField } from "@/components/forms/TextField";

interface ProfileFieldProps {
    label: string;
    value: ReactNode;
    isEditing: boolean;
    registration: UseFormRegisterReturn;
    error?: string;
    type?: string;
    required?: boolean;
    className?: string;
}

/** A profile value: plain text while viewing, an input while editing. */
export function ProfileField({
    label,
    value,
    isEditing,
    registration,
    error,
    type = "text",
    required,
    className,
}: ProfileFieldProps) {
    const text = required ? `${label} *` : label;

    if (isEditing) {
        return (
            <TextField
                label={text}
                type={type}
                error={error}
                containerClassName={className}
                {...registration}
            />
        );
    }

    return (
        <div className={className ? `space-y-2 ${className}` : "space-y-2"}>
            <Label asChild>
                <p>{label}</p>
            </Label>
            <div className="px-3 py-2 border border-input rounded-md min-h-10 break-words">
                {value || <span className="text-muted-foreground">—</span>}
            </div>
        </div>
    );
}
