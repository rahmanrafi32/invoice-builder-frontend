import { useState } from "react";
import dayjs from "dayjs";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MONTHS } from "@/lib/months";
import { cn } from "@/lib/utils";

interface MonthPickerProps {
    id?: string;
    /** Any date in the selected month. */
    value?: Date;
    /** Called with the first day of the chosen month. */
    onChange?: (date: Date) => void;
    onBlur?: () => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    invalid?: boolean;
    describedBy?: string;
}

/** Picks a month: a year switcher and a grid of the twelve months. */
export function MonthPicker({
    id,
    value,
    onChange,
    onBlur,
    placeholder = "Select month",
    className,
    disabled = false,
    invalid,
    describedBy,
}: MonthPickerProps) {
    const [open, setOpen] = useState(false);
    const [year, setYear] = useState(() => (value ?? new Date()).getFullYear());
    const today = new Date();

    const handleOpenChange = (next: boolean) => {
        if (next) setYear((value ?? new Date()).getFullYear());
        setOpen(next);
        if (!next) onBlur?.();
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    className={cn(
                        "w-60 justify-start text-left font-normal",
                        !value && "text-muted-foreground",
                        className,
                    )}
                    disabled={disabled}
                    aria-invalid={invalid ? true : undefined}
                    aria-describedby={describedBy}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" aria-hidden />
                    {value ? dayjs(value).format("MMMM YYYY") : placeholder}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3" align="start">
                <div className="mb-3 flex items-center justify-between">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label="Previous year"
                        onClick={() => setYear((y) => y - 1)}
                    >
                        <ChevronLeft className="h-4 w-4" aria-hidden />
                    </Button>
                    <span className="text-sm font-medium" aria-live="polite">
                        {year}
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label="Next year"
                        onClick={() => setYear((y) => y + 1)}
                    >
                        <ChevronRight className="h-4 w-4" aria-hidden />
                    </Button>
                </div>
                <div
                    className="grid grid-cols-3 gap-2"
                    role="group"
                    aria-label={`Months of ${year}`}
                >
                    {MONTHS.map((month, index) => {
                        const selected =
                            value?.getFullYear() === year && value.getMonth() === index;
                        const current = today.getFullYear() === year && today.getMonth() === index;
                        return (
                            <Button
                                key={month.value}
                                type="button"
                                size="sm"
                                variant={selected ? "default" : "ghost"}
                                className={cn(!selected && current && "border border-primary/40")}
                                aria-label={`${month.label} ${year}`}
                                aria-pressed={selected}
                                onClick={() => {
                                    onChange?.(new Date(year, index, 1));
                                    handleOpenChange(false);
                                }}
                            >
                                {month.label.slice(0, 3)}
                            </Button>
                        );
                    })}
                </div>
            </PopoverContent>
        </Popover>
    );
}
