import { useEffect, useState } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Edit2, Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { CurrencySelect } from "@/components/forms/CurrencySelect";
import { QueryError } from "@/components/common/QueryError";
import { getCurrencyOptions } from "@/lib/format";
import type { User } from "@/types/api";
import { useProfile, useUpdateProfile } from "../api";
import {
    profileSchema,
    toProfileFormValues,
    type ProfileFormValues,
    type ProfileInput,
} from "../schemas";
import { ProfileField } from "../components/ProfileField";
import { ChangePasswordCard } from "../components/ChangePasswordCard";

type ProfileKey = FieldPath<ProfileFormValues>;

interface FieldConfig {
    name: ProfileKey;
    label: string;
    required?: boolean;
    type?: string;
    wide?: boolean;
}

const SECTIONS: { title: string; description: string; fields: FieldConfig[] }[] = [
    {
        title: "Sender Information",
        description: "Your business information displayed on invoices",
        fields: [
            { name: "senderName", label: "Sender Name", required: true },
            { name: "senderEmail", label: "Sender Email", required: true, type: "email" },
            { name: "senderPhone", label: "Sender Phone", required: true, type: "tel" },
            { name: "senderTaxId", label: "Tax ID" },
            { name: "senderAddress", label: "Address", required: true, wide: true },
            { name: "senderCity", label: "City", required: true },
            { name: "senderCountry", label: "Country", required: true },
        ],
    },
    {
        title: "Bank Information",
        description: "Payment details printed on your invoices",
        fields: [
            { name: "bankName", label: "Bank Name", required: true },
            { name: "branchName", label: "Branch Name", required: true },
            { name: "accountNumber", label: "Account Number", required: true },
            { name: "accountHolderName", label: "Account Holder Name", required: true },
            { name: "routingCode", label: "Routing Code" },
            { name: "swiftCode", label: "SWIFT Code" },
        ],
    },
];

function currencyLabel(code: string): string {
    return getCurrencyOptions().find((option) => option.code === code)?.label ?? code;
}

export default function ProfilePage() {
    const profile = useProfile();

    if (profile.isPending) return <ProfileSkeleton />;
    if (profile.isError) {
        return (
            <div className="max-w-xl mx-auto px-4 py-16">
                <QueryError
                    error={profile.error}
                    title="Could not load your profile"
                    onRetry={() => void profile.refetch()}
                />
            </div>
        );
    }
    return <ProfileView user={profile.data} />;
}

function ProfileView({ user }: { user: User }) {
    const [isEditing, setIsEditing] = useState(false);
    const updateProfile = useUpdateProfile();

    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<ProfileFormValues, unknown, ProfileInput>({
        resolver: zodResolver(profileSchema),
        defaultValues: toProfileFormValues(user),
    });

    // Server data changed (saved here, or refetched): show it, unless the user is editing.
    useEffect(() => {
        if (!isEditing) reset(toProfileFormValues(user));
    }, [user, isEditing, reset]);

    const cancel = () => {
        reset(toProfileFormValues(user));
        setIsEditing(false);
    };

    const onSubmit = handleSubmit(
        (input) =>
            updateProfile.mutate(input, {
                onSuccess: () => {
                    toast.success("Profile updated successfully!");
                    setIsEditing(false);
                },
            }),
        () => toast.error("Please fix the errors in the form"),
    );

    const field = (config: FieldConfig) => (
        <ProfileField
            key={config.name}
            label={config.label}
            required={config.required}
            type={config.type}
            className={config.wide ? "sm:col-span-2" : undefined}
            value={String(user[config.name as keyof User] ?? "")}
            isEditing={isEditing}
            registration={register(config.name)}
            error={errors[config.name]?.message}
        />
    );

    const isSaving = updateProfile.isPending;

    return (
        <div className="min-h-screen bg-background">
            <form onSubmit={onSubmit} noValidate>
                <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
                    <div className="flex items-center justify-between gap-4">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                                    Account Settings
                                </h1>
                                <span
                                    className={
                                        user.isActive
                                            ? "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-700 dark:text-green-400"
                                            : "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-700 dark:text-red-400"
                                    }
                                >
                                    {user.isActive ? "● Active" : "● Inactive"}
                                </span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                Update your profile, billing information, and invoice preferences
                            </p>
                        </div>
                        <div className="flex gap-2">
                            {isEditing ? (
                                <>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={cancel}
                                        disabled={isSaving}
                                        className="gap-2 text-sm"
                                        aria-label="Cancel"
                                    >
                                        <X className="h-4 w-4" aria-hidden />
                                        <span className="hidden sm:inline">Cancel</span>
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={isSaving || !isDirty}
                                        className="gap-2 text-sm shadow-sm hover:shadow-md transition-all"
                                        aria-label="Save Changes"
                                    >
                                        {isSaving ? (
                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                        ) : (
                                            <Save className="h-4 w-4" aria-hidden />
                                        )}
                                        <span className="hidden sm:inline">
                                            {isSaving ? "Saving..." : "Save Changes"}
                                        </span>
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="gap-2 shadow-sm hover:shadow-md transition-all"
                                    aria-label="Edit"
                                >
                                    <Edit2 className="h-4 w-4" aria-hidden />
                                    <span className="hidden sm:inline">Edit</span>
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-2">
                    <Section
                        title="Personal Information"
                        description="Your primary account details"
                    >
                        <div className="space-y-2">
                            <Label asChild>
                                <p>Email Address</p>
                            </Label>
                            <div className="px-3 py-2 border border-input rounded-md bg-muted text-muted-foreground break-all">
                                {user.email}
                            </div>
                            {isEditing && (
                                <p className="text-xs text-muted-foreground">
                                    Please contact an administrator to change your email
                                </p>
                            )}
                        </div>
                        {field({ name: "name", label: "Full Name", required: true })}
                    </Section>

                    {SECTIONS.map((section) => (
                        <Section
                            key={section.title}
                            title={section.title}
                            description={section.description}
                        >
                            {section.fields.map(field)}
                        </Section>
                    ))}

                    <Section
                        title="Invoice Defaults"
                        description="Default settings for your generated invoices"
                        columns={3}
                    >
                        {field({ name: "invoicePrefix", label: "Invoice Prefix", required: true })}
                        {isEditing ? (
                            <Controller
                                control={control}
                                name="defaultCurrency"
                                render={({ field: currency, fieldState }) => (
                                    <CurrencySelect
                                        id="defaultCurrency"
                                        label="Default Currency *"
                                        value={currency.value}
                                        onChange={currency.onChange}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                        ) : (
                            <ProfileField
                                label="Default Currency"
                                value={currencyLabel(user.defaultCurrency)}
                                isEditing={false}
                                registration={register("defaultCurrency")}
                            />
                        )}
                        {field({
                            name: "defaultPaymentTermsDays",
                            label: "Payment Terms (Days)",
                            required: true,
                            type: "number",
                        })}
                    </Section>
                </div>
            </form>

            <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-8">
                <ChangePasswordCard />

                <Section title="Account Overview" description="Account status and creation date">
                    <div className="space-y-2">
                        <Label asChild>
                            <p>Status</p>
                        </Label>
                        <div className="px-3 py-2 border border-input rounded-md flex items-center gap-2">
                            <div
                                className={`w-2 h-2 rounded-full ${user.isActive ? "bg-green-500" : "bg-red-500"}`}
                            />
                            <span>{user.isActive ? "Active" : "Inactive"}</span>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label asChild>
                            <p>Member Since</p>
                        </Label>
                        <div className="px-3 py-2 border border-input rounded-md">
                            {new Date(user.createdAt).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                            })}
                        </div>
                    </div>
                </Section>
            </div>
        </div>
    );
}

function Section({
    title,
    description,
    columns = 2,
    children,
}: {
    title: string;
    description: string;
    columns?: 2 | 3;
    children: React.ReactNode;
}) {
    return (
        <Card className="mb-6 border-border/50">
            <CardHeader className="pb-4">
                <CardTitle className="text-lg">
                    <h2>{title}</h2>
                </CardTitle>
                <CardDescription className="text-xs">{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <div
                    className={`grid grid-cols-1 gap-6 ${columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
                >
                    {children}
                </div>
            </CardContent>
        </Card>
    );
}

function ProfileSkeleton() {
    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6" aria-label="Loading profile">
            <div className="flex items-center justify-between">
                <div className="flex-1 space-y-3">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-96 max-w-full" />
                </div>
                <Skeleton className="h-10 w-32" />
            </div>
            {[2, 6, 6].map((count, card) => (
                <Card key={card} className="border-border/50">
                    <CardHeader className="pb-4">
                        <Skeleton className="h-6 w-48 mb-2" />
                        <Skeleton className="h-4 w-64" />
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {Array.from({ length: count }, (_, i) => (
                                <div key={i} className="space-y-2">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
