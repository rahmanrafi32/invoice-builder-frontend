import { Controller, useForm, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { TextField } from "@/components/forms/TextField";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
import { useClientOptions } from "@/features/clients/api";
import { useCreateInvoice } from "../api";
import { invoiceFormSchema, toCreateInvoiceInput, type InvoiceFormValues } from "../schemas";
import { MonthPicker } from "./MonthPicker";

interface InvoiceFormProps {
    onSuccess?: () => void;
}

const DEFAULT_VALUES: DefaultValues<InvoiceFormValues> = {
    clientId: "",
    month: undefined,
    amount: "",
};

export default function InvoiceForm({ onSuccess }: InvoiceFormProps) {
    const clients = useClientOptions();
    const createInvoice = useCreateInvoice();
    const idempotency = useIdempotencyKey();

    const {
        control,
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<InvoiceFormValues>({
        resolver: zodResolver(invoiceFormSchema),
        defaultValues: DEFAULT_VALUES,
    });

    const onSubmit = handleSubmit((values) => {
        const input = toCreateInvoiceInput(values);
        createInvoice.mutate(
            // Submitting the same invoice again (e.g. after a timeout) reuses the key, so the
            // server creates it only once.
            { input, idempotencyKey: idempotency.forPayload(input) },
            {
                onSuccess: (invoice) => {
                    toast.success(`Invoice #${invoice.invoiceNumber} generated successfully`);
                    idempotency.reset();
                    reset(DEFAULT_VALUES);
                    onSuccess?.();
                },
            },
        );
    });

    const clientList = clients.data ?? [];
    const noClients = clients.isSuccess && clientList.length === 0;

    return (
        <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6 pt-4" noValidate>
            <div className="space-y-2">
                <Label htmlFor="invoice-client" className="text-sm sm:text-base font-medium">
                    Select Client *
                </Label>
                <Controller
                    control={control}
                    name="clientId"
                    render={({ field, fieldState }) => (
                        <Select
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={clients.isPending || noClients}
                        >
                            <SelectTrigger
                                id="invoice-client"
                                className="w-full"
                                aria-invalid={fieldState.error ? true : undefined}
                                aria-describedby={
                                    fieldState.error ? "invoice-client-error" : undefined
                                }
                            >
                                <SelectValue
                                    placeholder={
                                        clients.isPending
                                            ? "Loading clients..."
                                            : noClients
                                              ? "No clients available"
                                              : "Select a client"
                                    }
                                />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                                {clientList.map((client) => (
                                    <SelectItem key={client.id} value={client.id}>
                                        {client.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                />
                {errors.clientId && (
                    <p id="invoice-client-error" className="text-sm text-destructive">
                        {errors.clientId.message}
                    </p>
                )}
                {clients.isError && (
                    <p className="text-sm text-destructive">
                        Could not load clients.{" "}
                        <button
                            type="button"
                            className="underline"
                            onClick={() => void clients.refetch()}
                        >
                            Try again
                        </button>
                    </p>
                )}
                {noClients && (
                    <p className="text-xs text-muted-foreground">
                        💡{" "}
                        <Link to="/clients" className="text-primary underline" onClick={onSuccess}>
                            Create a client
                        </Link>{" "}
                        first to generate invoices
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="invoice-month" className="text-sm sm:text-base font-medium">
                    Month *
                </Label>
                <Controller
                    control={control}
                    name="month"
                    render={({ field, fieldState }) => (
                        <MonthPicker
                            id="invoice-month"
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            placeholder="Pick a month"
                            className="w-full"
                            invalid={Boolean(fieldState.error)}
                            describedBy={fieldState.error ? "invoice-month-error" : undefined}
                        />
                    )}
                />
                {errors.month && (
                    <p id="invoice-month-error" className="text-sm text-destructive">
                        {errors.month.message}
                    </p>
                )}
            </div>

            <TextField
                label="Amount *"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="50000"
                className="text-sm sm:text-base"
                error={errors.amount?.message}
                {...register("amount")}
            />

            <Button
                type="submit"
                className="w-full text-sm sm:text-base h-9 sm:h-10"
                disabled={createInvoice.isPending || noClients}
            >
                {createInvoice.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {createInvoice.isPending ? "Generating PDF..." : "Generate PDF"}
            </Button>
        </form>
    );
}
