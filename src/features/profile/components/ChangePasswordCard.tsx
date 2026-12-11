import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/forms/TextField";
import { PasswordRequirements } from "@/components/common/PasswordRequirements";
import { getErrorMessage, getHttpStatus } from "@/lib/errors";
import { changePasswordSchema, type ChangePasswordInput } from "@/features/auth/schemas";
import { useChangePassword } from "../api";

const EMPTY: ChangePasswordInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function ChangePasswordCard() {
    const changePassword = useChangePassword();
    const {
        register,
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors },
    } = useForm<ChangePasswordInput>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: EMPTY,
    });
    const newPassword = useWatch({ control, name: "newPassword" });

    const onSubmit = handleSubmit(({ currentPassword, newPassword }) =>
        changePassword.mutate(
            { currentPassword, newPassword },
            {
                onSuccess: () => {
                    toast.success("Password changed successfully");
                    reset(EMPTY);
                },
                onError: (error) => {
                    if (getHttpStatus(error) === 401) {
                        setError("currentPassword", {
                            message: getErrorMessage(error, "Current password is incorrect"),
                        });
                    }
                },
            },
        ),
    );

    return (
        <Card className="mb-6 border-border/50">
            <CardHeader className="pb-4">
                <CardTitle className="text-lg">
                    <h2>Change Password</h2>
                </CardTitle>
                <CardDescription className="text-xs">
                    Other devices stay signed in until their session expires
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={onSubmit} className="space-y-4 max-w-xl" noValidate>
                    <TextField
                        label="Current Password *"
                        type="password"
                        autoComplete="current-password"
                        error={errors.currentPassword?.message}
                        {...register("currentPassword")}
                    />
                    <TextField
                        label="New Password *"
                        type="password"
                        autoComplete="new-password"
                        error={errors.newPassword?.message}
                        hint={newPassword ? <PasswordRequirements password={newPassword} /> : null}
                        {...register("newPassword")}
                    />
                    <TextField
                        label="Confirm New Password *"
                        type="password"
                        autoComplete="new-password"
                        error={errors.confirmPassword?.message}
                        {...register("confirmPassword")}
                    />
                    <Button type="submit" disabled={changePassword.isPending}>
                        {changePassword.isPending && (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        )}
                        Change Password
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
