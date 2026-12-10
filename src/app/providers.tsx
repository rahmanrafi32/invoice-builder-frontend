import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { createQueryClient } from "@/lib/query-client";

export function AppProviders({ children }: { children: ReactNode }) {
    const [queryClient] = useState(createQueryClient);

    return (
        <ThemeProvider attribute="class" defaultTheme="system">
            <QueryClientProvider client={queryClient}>
                <AuthProvider>{children}</AuthProvider>
                <Toaster richColors position="top-right" />
                <Analytics />
            </QueryClientProvider>
        </ThemeProvider>
    );
}
