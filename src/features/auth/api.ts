import { api } from "@/lib/api-client";
import type { AuthResponse, User } from "@/types/api";
import type { ChangePasswordInput, LoginInput, RegisterInput } from "./schemas";
import type { ProfileInput } from "@/features/profile/schemas";

export const authApi = {
    login: (input: LoginInput) => api.post<AuthResponse>("/auth/login", input).then((r) => r.data),

    register: (input: RegisterInput) =>
        api.post<AuthResponse>("/auth/register", input).then((r) => r.data),

    logout: () => api.post<void>("/auth/logout").then(() => undefined),

    getProfile: (signal?: AbortSignal) =>
        api.get<User>("/auth/profile", { signal }).then((r) => r.data),

    updateProfile: (input: ProfileInput) =>
        api.put<User>("/auth/profile", input).then((r) => r.data),

    changePassword: (input: Pick<ChangePasswordInput, "currentPassword" | "newPassword">) =>
        api.patch<{ message: string }>("/auth/password", input).then((r) => r.data),
};
