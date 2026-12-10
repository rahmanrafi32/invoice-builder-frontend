import { defineConfig, devices } from "@playwright/test";
import { PORTS, URLS } from "./e2e/support/stack";

/**
 * Full-stack end-to-end tests: the production build of this app, the real backend
 * (../invoice-builder-backend, built; override with BACKEND_DIR), PostgreSQL in Docker
 * (started and removed by e2e/support/start-backend.ts) and a fake Cloudinary.
 * Requires Docker. Run with `npm run test:e2e`.
 */
export default defineConfig({
    testDir: "./e2e",
    fullyParallel: false,
    workers: 1, // shared database and the API's per-IP rate limits
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    timeout: 60_000,
    reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: URLS.frontend,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: [
        {
            command: "node e2e/support/fake-cloudinary.mjs",
            url: `${URLS.cloudinary}/health`,
            env: { FAKE_CLOUDINARY_PORT: String(PORTS.cloudinary) },
            reuseExistingServer: false,
        },
        {
            command: "node e2e/support/start-backend.ts",
            url: `${URLS.backend}/health`,
            reuseExistingServer: false,
            timeout: 120_000,
            gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
        },
        {
            command: `npm run build && npx vite preview --port ${PORTS.frontend} --strictPort`,
            url: URLS.frontend,
            env: { VITE_API_URL: URLS.backend, PDF_FRAME_ORIGINS: URLS.cloudinary },
            reuseExistingServer: false,
            timeout: 180_000,
        },
    ],
});
