/// <reference types="vitest/config" />
import { resolve } from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const DEFAULT_PDF_FRAME_ORIGINS = "https://api.cloudinary.com https://res.cloudinary.com";

/**
 * Adds a Content-Security-Policy to production builds (the dev server needs inline scripts for
 * HMR). `frame-ancestors` cannot be set from a meta tag, so it is sent as a header by the
 * hosting config (staticwebapp.config.json / vercel.json).
 */
function contentSecurityPolicy(apiUrl: string, pdfFrameOrigins: string): Plugin {
    const policy = [
        "default-src 'self'",
        "script-src 'self'",
        // Radix UI and sonner set inline styles.
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        `connect-src 'self' ${new URL(apiUrl).origin}`,
        `frame-src ${pdfFrameOrigins}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ].join("; ");

    return {
        name: "content-security-policy",
        apply: "build",
        transformIndexHtml: (html) =>
            html.replace(
                "<head>",
                `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
            ),
    };
}

export default defineConfig(({ command, mode }) => {
    const env = loadEnv(mode, process.cwd(), "");
    const apiUrl = env.VITE_API_URL;

    if (command === "build" && !apiUrl) {
        throw new Error("VITE_API_URL must be set to build the app (see .env.example).");
    }

    return {
        plugins: [
            react(),
            tailwindcss(),
            ...(apiUrl
                ? [
                      contentSecurityPolicy(
                          apiUrl,
                          env.PDF_FRAME_ORIGINS || DEFAULT_PDF_FRAME_ORIGINS,
                      ),
                  ]
                : []),
        ],
        resolve: {
            alias: {
                "@": resolve(__dirname, "./src"),
            },
        },
        build: {
            rollupOptions: {
                output: {
                    // React rarely changes between deploys: a separate chunk stays cached.
                    manualChunks(id) {
                        if (
                            /\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(
                                id,
                            )
                        ) {
                            return "vendor-react";
                        }
                    },
                },
            },
        },
        test: {
            environment: "jsdom",
            setupFiles: ["./src/test/setup.ts"],
            include: ["src/**/*.test.{ts,tsx}"],
            env: { VITE_API_URL: "http://api.test" },
            restoreMocks: true,
            coverage: {
                include: ["src/**/*.{ts,tsx}"],
                exclude: ["src/components/ui/**", "src/test/**", "src/main.tsx"],
            },
        },
    };
});
