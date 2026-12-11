import { useMemo } from "react";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { getCurrencyOptions } from "@/lib/format";

interface CurrencySelectProps {
    id: string;
    label: string;
    value: string;
    onChange(value: string): void;
    error?: string;
}

export function CurrencySelect({ id, label, value, onChange, error }: CurrencySelectProps) {
    const options = useMemo(() => {
        const all = getCurrencyOptions();
        // Keep a saved code selectable even if this browser does not know it.
        return value && !all.some((option) => option.code === value)
            ? [{ code: value, label: value }, ...all]
            : all;
    }, [value]);

    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger
                    id={id}
                    className="w-full"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                >
                    <SelectValue placeholder="Select a currency" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                    {options.map((option) => (
                        <SelectItem key={option.code} value={option.code}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {error && (
                <p id={`${id}-error`} className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
