import { defineConfig, devices } from "@playwright/test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PORTS, URLS } from "./support/stack";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Full-stack end-to-end tests: the production build of this app, the real backend
 * (../invoice-builder-backend, built; override with BACKEND_DIR), PostgreSQL in Docker
 * (started and removed by support/start-backend.ts) and a fake Cloudinary.
 * Requires Docker. Run with `npm run test:e2e`.
 */
export default defineConfig({
    testDir: ".", // paths here are relative to e2e/
    outputDir: "test-results", // traces/screenshots of failures, in e2e/ (gitignored)
    fullyParallel: false,
    workers: 1, // shared database and the API's per-IP rate limits
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    timeout: 60_000,
    reporter: process.env.CI
        ? [["github"], ["html", { open: "never", outputFolder: "playwright-report" }]]
        : "list",
    use: {
        baseURL: URLS.frontend,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: [
        {
            command: "node support/fake-cloudinary.mjs",
            url: `${URLS.cloudinary}/health`,
            env: { FAKE_CLOUDINARY_PORT: String(PORTS.cloudinary) },
            reuseExistingServer: false,
        },
        {
            command: "node support/start-backend.ts",
            url: `${URLS.backend}/health`,
            reuseExistingServer: false,
            timeout: 120_000,
            gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
        },
        {
            command: `npm run build && npx vite preview --port ${PORTS.frontend} --strictPort`,
            cwd: projectRoot,
            url: URLS.frontend,
            env: { VITE_API_URL: URLS.backend, PDF_FRAME_ORIGINS: URLS.cloudinary },
            reuseExistingServer: false,
            timeout: 180_000,
        },
    ],
});
