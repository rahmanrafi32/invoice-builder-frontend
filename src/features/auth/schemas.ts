import { z } from "zod/mini";
import { profileSchema } from "@/features/profile/schemas";

export const emailSchema = z.pipe(
    z.string().check(z.trim(), z.minLength(1, "Email is required"), z.maxLength(255)),
    z.email("Please enter a valid email address"),
);

/** Same rules as the API (class-validator IsStrongPassword + bcrypt's 72-byte limit). */
export const PASSWORD_RULES = [
    { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
    { label: "At least one lowercase letter", test: (value: string) => /[a-z]/.test(value) },
    { label: "At least one uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
    { label: "At least one number", test: (value: string) => /\d/.test(value) },
    {
        label: "At least one special character (e.g. !@#$%)",
        test: (value: string) => /[^A-Za-z0-9]/.test(value),
    },
] as const;

export const strongPasswordSchema = z.string().check(
    z.minLength(1, "Password is required"),
    z.maxLength(72, "Password must be at most 72 characters"),
    z.refine(
        (value) => PASSWORD_RULES.every((rule) => rule.test(value)),
        "Password does not meet the requirements",
    ),
);

const nameSchema = z
    .string()
    .check(z.trim(), z.minLength(2, "Name must be at least 2 characters"), z.maxLength(255));
const requiredString = (message: string) => z.string().check(z.minLength(1, message));

/** Adds a "Passwords do not match" error on `confirmPassword`. */
const passwordsMatch = <T extends { confirmPassword: string }>(field: keyof T & string) =>
    z.refine<T>((data) => data[field] === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

export const loginSchema = z.object({
    email: emailSchema,
    password: requiredString("Password is required"),
});
export type LoginInput = z.infer<typeof loginSchema>;

const accountShape = {
    email: emailSchema,
    name: nameSchema,
    password: strongPasswordSchema,
    confirmPassword: requiredString("Please confirm your password"),
};

export const accountSchema = z
    .object(accountShape)
    .check(passwordsMatch<z.output<z.ZodMiniObject<typeof accountShape>>>("password"));

/** Registration form: account credentials plus the profile (sender, bank, invoice settings). */
const registerShape = {
    ...z.omit(profileSchema, { name: true, senderName: true, senderEmail: true }).shape,
    ...accountShape,
};

export const registerFormSchema = z
    .object(registerShape)
    .check(passwordsMatch<z.output<z.ZodMiniObject<typeof registerShape>>>("password"));
export type RegisterFormValues = z.input<typeof registerFormSchema>;
export type RegisterFormOutput = z.output<typeof registerFormSchema>;

/** Body of POST /auth/register. */
export type RegisterInput = Omit<RegisterFormOutput, "confirmPassword"> & {
    senderName: string;
    senderEmail: string;
};

export function toRegisterInput(values: RegisterFormOutput): RegisterInput {
    const { confirmPassword: _confirmPassword, ...input } = values;
    // The sender shown on invoices starts as the account holder; it can be changed in the profile.
    return { ...input, senderName: input.name, senderEmail: input.email };
}

const changePasswordShape = {
    currentPassword: requiredString("Current password is required"),
    newPassword: strongPasswordSchema,
    confirmPassword: requiredString("Please confirm your new password"),
};
type ChangePasswordShape = z.output<z.ZodMiniObject<typeof changePasswordShape>>;

export const changePasswordSchema = z.object(changePasswordShape).check(
    passwordsMatch<ChangePasswordShape>("newPassword"),
    z.refine<ChangePasswordShape>((data) => data.newPassword !== data.currentPassword, {
        message: "The new password must be different from the current one",
        path: ["newPassword"],
    }),
);
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
