import { createContext } from "react";
import type { User } from "@/types/api";
import type { LoginInput, RegisterInput } from "./schemas";

export interface AuthContextValue {
    user: User | null;
    isAuthenticated: boolean;
    login(input: LoginInput): Promise<User>;
    register(input: RegisterInput): Promise<User>;
    logout(): Promise<void>;
    /** Updates the signed-in user after a profile change. */
    setUser(user: User): void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
