import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { TextField } from "@/components/forms/TextField";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
import type { Client } from "@/types/api";
import { useCreateClient, useUpdateClient } from "../api";
import { clientSchema, EMPTY_CLIENT, toClientFormValues, type ClientInput } from "../schemas";

interface ClientFormDialogProps {
    open: boolean;
    onOpenChange(open: boolean): void;
    /** The client to edit; omitted to create one. */
    client?: Client | null;
}

export function ClientFormDialog({ open, onOpenChange, client }: ClientFormDialogProps) {
    const isEditing = Boolean(client);
    const createClient = useCreateClient();
    const updateClient = useUpdateClient();
    const idempotency = useIdempotencyKey();
    const isSaving = createClient.isPending || updateClient.isPending;

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<ClientInput>({
        resolver: zodResolver(clientSchema),
        defaultValues: EMPTY_CLIENT,
    });

    // Load the client (or a blank form) every time the dialog opens.
    useEffect(() => {
        if (open) {
            reset(client ? toClientFormValues(client) : EMPTY_CLIENT);
            idempotency.reset();
        }
    }, [open, client, reset, idempotency]);

    const onSubmit = handleSubmit(async (input) => {
        if (client) {
            await updateClient.mutateAsync({ id: client.id, input });
            toast.success("Client updated successfully!");
        } else {
            await createClient.mutateAsync({
                input,
                idempotencyKey: idempotency.forPayload(input),
            });
            toast.success("Client created successfully!");
        }
        onOpenChange(false);
    });

    return (
        <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{isEditing ? "Edit Client" : "Add New Client"}</DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? "Update the client information below."
                            : "Fill in the client details to create a new client."}
                    </DialogDescription>
                </DialogHeader>

                <form
                    // Errors are shown by the global mutation error toast.
                    onSubmit={(event) => onSubmit(event).catch(() => undefined)}
                    className="space-y-4"
                    noValidate
                >
                    <TextField
                        label="Client Name *"
                        placeholder="e.g., ABC Corporation"
                        error={errors.name?.message}
                        {...register("name")}
                    />
                    <TextField
                        label="Email *"
                        type="email"
                        placeholder="client@example.com"
                        error={errors.email?.message}
                        {...register("email")}
                    />
                    <TextField
                        label="Phone *"
                        type="tel"
                        placeholder="+1234567890"
                        error={errors.phone?.message}
                        {...register("phone")}
                    />
                    <TextField
                        label="Address *"
                        placeholder="Street address"
                        error={errors.address?.message}
                        {...register("address")}
                    />
                    <TextField
                        label="City *"
                        placeholder="City"
                        error={errors.city?.message}
                        {...register("city")}
                    />
                    <TextField
                        label="Country *"
                        placeholder="Country"
                        error={errors.country?.message}
                        {...register("country")}
                    />
                    <TextField
                        label="Tax ID (Optional)"
                        placeholder="XX-XXXXXXX"
                        error={errors.taxId?.message}
                        {...register("taxId")}
                    />
                    <TextField
                        label="Website (Optional)"
                        type="url"
                        placeholder="https://example.com"
                        error={errors.website?.message}
                        {...register("website")}
                    />

                    <div className="flex gap-3 justify-end pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isSaving}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Saving...
                                </>
                            ) : (
                                "Save Client"
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
