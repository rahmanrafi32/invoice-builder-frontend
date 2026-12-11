import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MONTHS } from "@/lib/months";
import type { Client } from "@/types/api";

export interface InvoiceFilterValues {
    clientId: string;
    /** `YYYY-MM` or "" */
    month: string;
}

interface InvoiceFiltersProps {
    value: InvoiceFilterValues;
    onChange(value: InvoiceFilterValues): void;
    clients: Client[];
    clientsLoading: boolean;
}

const ALL = "__all__";

function yearOptions(selectedYear: string): string[] {
    const current = new Date().getFullYear();
    const years = new Set<string>();
    for (let year = current + 1; year >= current - 5; year--) years.add(String(year));
    if (selectedYear) years.add(selectedYear);
    return [...years].sort().reverse();
}

/** Filters apply as soon as they are chosen; a month filter needs both a year and a month. */
export function InvoiceFilters({ value, onChange, clients, clientsLoading }: InvoiceFiltersProps) {
    const [appliedYear, appliedMonth] = value.month ? value.month.split("-") : ["", ""];
    // A chosen year without a month is not a filter yet; it only lives here.
    const [draftYear, setDraftYear] = useState(appliedYear);
    const year = appliedYear || draftYear;
    const selectedClient = clients.find((client) => client.id === value.clientId);
    const hasFilters = Boolean(value.clientId || value.month || draftYear);

    const changeYear = (nextYear: string) => {
        setDraftYear(nextYear);
        onChange({ ...value, month: appliedMonth ? `${nextYear}-${appliedMonth}` : "" });
    };

    const reset = () => {
        setDraftYear("");
        onChange({ clientId: "", month: "" });
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Select
                    value={value.clientId || ALL}
                    onValueChange={(clientId) =>
                        onChange({ ...value, clientId: clientId === ALL ? "" : clientId })
                    }
                    disabled={clientsLoading}
                >
                    <SelectTrigger className="flex-1 text-sm sm:text-base" aria-label="Client">
                        <SelectValue
                            placeholder={clientsLoading ? "Loading clients..." : "All clients"}
                        />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                        <SelectItem value={ALL}>All clients</SelectItem>
                        {clients.map((client) => (
                            <SelectItem key={client.id} value={client.id}>
                                {client.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={year} onValueChange={changeYear}>
                    <SelectTrigger className="w-full sm:w-40" aria-label="Year">
                        <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent>
                        {yearOptions(year).map((option) => (
                            <SelectItem key={option} value={option}>
                                {option}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select
                    value={appliedMonth}
                    onValueChange={(month) => onChange({ ...value, month: `${year}-${month}` })}
                    disabled={!year}
                >
                    <SelectTrigger className="w-full sm:w-40" aria-label="Month">
                        <SelectValue placeholder="Select month" />
                    </SelectTrigger>
                    <SelectContent>
                        {MONTHS.map((month) => (
                            <SelectItem key={month.value} value={month.value}>
                                {month.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {hasFilters && (
                    <Button
                        variant="outline"
                        onClick={reset}
                        className="gap-2 text-sm sm:text-base w-full sm:w-auto"
                    >
                        <X className="h-4 w-4" aria-hidden />
                        Reset
                    </Button>
                )}
            </div>

            {(selectedClient || value.month) && (
                <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                    <span>Filtered by:</span>
                    <div className="flex flex-wrap gap-2">
                        {selectedClient && (
                            <span className="px-2 py-1 bg-primary/10 text-primary rounded-md">
                                {selectedClient.name}
                            </span>
                        )}
                        {value.month && (
                            <span className="px-2 py-1 bg-primary/10 text-primary rounded-md">
                                {MONTHS.find((m) => m.value === appliedMonth)?.label} {appliedYear}
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
