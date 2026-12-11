import { useState } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/forms/TextField";
import { CurrencySelect } from "@/components/forms/CurrencySelect";
import { PasswordRequirements } from "@/components/common/PasswordRequirements";
import { cn } from "@/lib/utils";
import { useAuth } from "../use-auth";
import {
    registerFormSchema,
    toRegisterInput,
    type RegisterFormOutput,
    type RegisterFormValues,
} from "../schemas";

type Field = FieldPath<RegisterFormValues>;

const STEPS: { title: string; description: string; fields: Field[] }[] = [
    {
        title: "Account",
        description: "Account Credentials",
        fields: ["email", "name", "password", "confirmPassword"],
    },
    {
        title: "Business",
        description: "Business Details",
        fields: ["senderPhone", "senderTaxId", "senderAddress", "senderCity", "senderCountry"],
    },
    {
        title: "Banking",
        description: "Banking Information",
        fields: [
            "bankName",
            "branchName",
            "accountNumber",
            "accountHolderName",
            "routingCode",
            "swiftCode",
        ],
    },
    {
        title: "Settings",
        description: "Invoice Preferences",
        fields: ["invoicePrefix", "defaultCurrency", "defaultPaymentTermsDays"],
    },
];

const DEFAULT_VALUES: RegisterFormValues = {
    email: "",
    name: "",
    password: "",
    confirmPassword: "",
    senderPhone: "",
    senderAddress: "",
    senderCity: "",
    senderCountry: "",
    senderTaxId: "",
    bankName: "",
    accountNumber: "",
    accountHolderName: "",
    routingCode: "",
    swiftCode: "",
    branchName: "",
    invoicePrefix: "INV",
    defaultCurrency: "USD",
    defaultPaymentTermsDays: 7,
};

export default function RegisterPage() {
    const { register: registerAccount } = useAuth();
    const [stepIndex, setStepIndex] = useState(0);
    const step = STEPS[stepIndex];
    const isLastStep = stepIndex === STEPS.length - 1;

    const {
        register,
        control,
        handleSubmit,
        trigger,
        formState: { errors },
    } = useForm<RegisterFormValues, unknown, RegisterFormOutput>({
        resolver: zodResolver(registerFormSchema),
        defaultValues: DEFAULT_VALUES,
        mode: "onTouched",
    });
    const password = useWatch({ control, name: "password" });

    const mutation = useMutation({
        mutationFn: (values: RegisterFormOutput) => registerAccount(toRegisterInput(values)),
        onSuccess: () => toast.success("Registration successful! Logging you in..."),
    });

    const goTo = (index: number) => {
        setStepIndex(index);
        window.scrollTo(0, 0);
    };

    const handleNext = async () => {
        if (await trigger(step.fields, { shouldFocus: true })) {
            goTo(stepIndex + 1);
        } else {
            toast.error("Please fix the errors in this step");
        }
    };

    const onSubmit = handleSubmit(
        (values) => mutation.mutate(values),
        (fieldErrors) => {
            // Errors on an earlier step (e.g. changed in another tab of the form): go back there.
            const firstInvalid = STEPS.findIndex((s) => s.fields.some((f) => f in fieldErrors));
            if (firstInvalid !== -1 && firstInvalid !== stepIndex) goTo(firstInvalid);
            toast.error("Please fix the errors in this step");
        },
    );

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <Card className="w-full max-w-2xl">
                <CardHeader className="space-y-2">
                    <CardTitle className="text-2xl">
                        <h1>Create Your Account</h1>
                    </CardTitle>
                    <CardDescription>
                        Set up your Invoice Builder account to start creating professional invoices
                        in minutes
                    </CardDescription>
                </CardHeader>

                <div className="px-6 pt-4 pb-2">
                    <p className="text-xs text-muted-foreground mb-3" aria-live="polite">
                        Step {stepIndex + 1} of {STEPS.length} — {step.description}
                    </p>
                    <ol className="flex gap-2">
                        {STEPS.map((s, index) => (
                            <li
                                key={s.title}
                                className="flex-1"
                                aria-current={index === stepIndex ? "step" : undefined}
                            >
                                <div
                                    className={cn(
                                        "h-2 rounded-full transition-colors",
                                        index <= stepIndex ? "bg-primary" : "bg-muted",
                                    )}
                                />
                                <p className="text-xs mt-1 text-center text-muted-foreground">
                                    {s.title}
                                </p>
                            </li>
                        ))}
                    </ol>
                </div>

                <CardContent>
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            // Enter on an intermediate step moves on instead of submitting.
                            if (isLastStep) void onSubmit(event);
                            else void handleNext();
                        }}
                        className="space-y-6"
                        noValidate
                    >
                        {stepIndex === 0 && (
                            <div className="space-y-4">
                                <TextField
                                    label="Email Address *"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    error={errors.email?.message}
                                    {...register("email")}
                                />
                                <TextField
                                    label="Full Name *"
                                    autoComplete="name"
                                    placeholder="John Doe"
                                    error={errors.name?.message}
                                    {...register("name")}
                                />
                                <TextField
                                    label="Password *"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="••••••••"
                                    error={errors.password?.message}
                                    hint={<PasswordRequirements password={password} />}
                                    {...register("password")}
                                />
                                <TextField
                                    label="Confirm Password *"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="••••••••"
                                    error={errors.confirmPassword?.message}
                                    {...register("confirmPassword")}
                                />
                            </div>
                        )}

                        {stepIndex === 1 && (
                            <div className="space-y-4">
                                <TextField
                                    label="Business Phone *"
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="+1-555-0123"
                                    error={errors.senderPhone?.message}
                                    {...register("senderPhone")}
                                />
                                <TextField
                                    label="Tax ID"
                                    placeholder="12-3456789"
                                    error={errors.senderTaxId?.message}
                                    {...register("senderTaxId")}
                                />
                                <TextField
                                    label="Address *"
                                    autoComplete="street-address"
                                    placeholder="123 Main Street, Suite 100"
                                    error={errors.senderAddress?.message}
                                    {...register("senderAddress")}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <TextField
                                        label="City *"
                                        autoComplete="address-level2"
                                        placeholder="New York"
                                        error={errors.senderCity?.message}
                                        {...register("senderCity")}
                                    />
                                    <TextField
                                        label="Country *"
                                        autoComplete="country-name"
                                        placeholder="USA"
                                        error={errors.senderCountry?.message}
                                        {...register("senderCountry")}
                                    />
                                </div>
                            </div>
                        )}

                        {stepIndex === 2 && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <TextField
                                        label="Bank Name *"
                                        placeholder="Chase Bank"
                                        error={errors.bankName?.message}
                                        {...register("bankName")}
                                    />
                                    <TextField
                                        label="Branch Name *"
                                        placeholder="Main Branch"
                                        error={errors.branchName?.message}
                                        {...register("branchName")}
                                    />
                                </div>
                                <TextField
                                    label="Account Number *"
                                    placeholder="9876543210"
                                    error={errors.accountNumber?.message}
                                    {...register("accountNumber")}
                                />
                                <TextField
                                    label="Account Holder Name *"
                                    placeholder="John Doe"
                                    error={errors.accountHolderName?.message}
                                    {...register("accountHolderName")}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <TextField
                                        label="Routing Code (Optional)"
                                        placeholder="021000021"
                                        error={errors.routingCode?.message}
                                        {...register("routingCode")}
                                    />
                                    <TextField
                                        label="SWIFT Code (Optional)"
                                        placeholder="CHASUS33"
                                        error={errors.swiftCode?.message}
                                        {...register("swiftCode")}
                                    />
                                </div>
                            </div>
                        )}

                        {stepIndex === 3 && (
                            <div className="space-y-4">
                                <TextField
                                    label="Invoice Prefix *"
                                    placeholder="INV"
                                    error={errors.invoicePrefix?.message}
                                    {...register("invoicePrefix")}
                                />
                                <Controller
                                    control={control}
                                    name="defaultCurrency"
                                    render={({ field, fieldState }) => (
                                        <CurrencySelect
                                            id="defaultCurrency"
                                            label="Default Currency *"
                                            value={field.value}
                                            onChange={field.onChange}
                                            error={fieldState.error?.message}
                                        />
                                    )}
                                />
                                <TextField
                                    label="Payment Terms (Days) *"
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={365}
                                    placeholder="7"
                                    error={errors.defaultPaymentTermsDays?.message}
                                    {...register("defaultPaymentTermsDays")}
                                />
                            </div>
                        )}

                        <div className="flex gap-3 pt-6">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => goTo(stepIndex - 1)}
                                disabled={stepIndex === 0 || mutation.isPending}
                                className="gap-2"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                Previous
                            </Button>

                            {isLastStep ? (
                                <Button
                                    type="submit"
                                    disabled={mutation.isPending}
                                    className="ml-auto gap-2"
                                >
                                    {mutation.isPending ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        "Create Account"
                                    )}
                                </Button>
                            ) : (
                                <Button type="submit" className="ml-auto gap-2">
                                    Next
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            )}
                        </div>

                        <p className="text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link to="/login" className="text-primary hover:underline font-medium">
                                Sign in here
                            </Link>
                        </p>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
