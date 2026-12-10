import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/features/auth/api";
import { useAuth } from "@/features/auth/use-auth";
import type { ProfileInput } from "./schemas";

export const profileKeys = { me: ["profile"] as const };

export function useProfile() {
    return useQuery({
        queryKey: profileKeys.me,
        queryFn: ({ signal }) => authApi.getProfile(signal),
    });
}

export function useUpdateProfile() {
    const queryClient = useQueryClient();
    const { setUser } = useAuth();
    return useMutation({
        mutationFn: (input: ProfileInput) => authApi.updateProfile(input),
        onSuccess: (user) => {
            queryClient.setQueryData(profileKeys.me, user);
            setUser(user); // the navbar shows the user's name
        },
    });
}

export function useChangePassword() {
    return useMutation({ mutationFn: authApi.changePassword });
}
