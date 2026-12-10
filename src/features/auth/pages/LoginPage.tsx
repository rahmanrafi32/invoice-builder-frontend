import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/forms/TextField";
import { getErrorMessage, getHttpStatus } from "@/lib/errors";
import { useAuth } from "../use-auth";
import { loginSchema, type LoginInput } from "../schemas";

export default function LoginPage() {
    const { login } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });

    // On success the session changes and the public-only route sends the user on.
    const mutation = useMutation({
        mutationFn: login,
        meta: { skipErrorToast: true },
        onSuccess: () => toast.success("Login successful!"),
    });

    const loginError =
        mutation.error &&
        (getHttpStatus(mutation.error) === 401
            ? "Invalid email or password"
            : getErrorMessage(mutation.error, "Login failed"));

    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center space-y-3 mb-8">
                    <h1 className="text-4xl font-bold tracking-tight">Sign In to Your Account</h1>
                    <p className="text-muted-foreground text-base">
                        Access your Invoice Builder account to manage your professional invoicing
                        and payments
                    </p>
                </div>

                <Card className="border-border/50 shadow-sm">
                    <CardHeader className="space-y-2 pb-4">
                        <CardTitle className="text-lg">Sign In</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">
                            Enter your credentials to continue
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={handleSubmit((values) => mutation.mutate(values))}
                            className="space-y-4"
                            noValidate
                        >
                            {loginError && (
                                <p
                                    role="alert"
                                    className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                                >
                                    {loginError}
                                </p>
                            )}

                            <TextField
                                label="Email Address"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                className="h-10"
                                error={errors.email?.message}
                                {...register("email")}
                            />

                            <TextField
                                label="Password"
                                type="password"
                                autoComplete="current-password"
                                placeholder="••••••••"
                                className="h-10"
                                error={errors.password?.message}
                                {...register("password")}
                            />

                            <Button
                                type="submit"
                                className="w-full h-10 text-base font-medium"
                                disabled={mutation.isPending}
                            >
                                {mutation.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Signing in...
                                    </>
                                ) : (
                                    "Sign In"
                                )}
                            </Button>

                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-border/50" />
                                </div>
                                <div className="relative flex justify-center text-xs">
                                    <span className="px-2 bg-background text-muted-foreground">
                                        New to Invoice Builder?
                                    </span>
                                </div>
                            </div>

                            <Button
                                variant="outline"
                                className="w-full h-10 text-base font-medium"
                                asChild
                            >
                                <Link to="/register">Create Account</Link>
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="text-center text-xs text-muted-foreground space-y-2 mt-8">
                    <p>Secure access to your invoicing platform</p>
                    <p>© {new Date().getFullYear()} Invoice Builder. All rights reserved.</p>
                </div>
            </div>
        </div>
    );
}
