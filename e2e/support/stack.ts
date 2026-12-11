import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** Ports and settings of the local stack the end-to-end tests run against. */
export const BACKEND_DIR = resolve(
    process.env.BACKEND_DIR ?? resolve(here, "../../../invoice-builder-backend"),
);
export const STATE_DIR = resolve(here, "../.state"); // no .env here: nothing leaks in

export const PORTS = { frontend: 4173, backend: 3999, cloudinary: 9998, postgres: 55432 };
export const URLS = {
    frontend: `http://localhost:${PORTS.frontend}`,
    backend: `http://localhost:${PORTS.backend}`,
    cloudinary: `http://localhost:${PORTS.cloudinary}`,
};

export const DB_CONTAINER = "invoice-builder-e2e-db";
export const DB = { user: "e2e", password: "e2e", name: "invoice_e2e" };

/** Short-lived access tokens, so the tests exercise the token refresh constantly. */
export const ACCESS_TOKEN_TTL_SECONDS = 20;

export const backendEnv: Record<string, string> = {
    NODE_ENV: "development",
    PORT: String(PORTS.backend),
    JWT_SECRET: "e2e-access-secret-0123456789abcdefghij",
    JWT_REFRESH_SECRET: "e2e-refresh-secret-0123456789abcdefghij",
    JWT_ACCESS_EXPIRES_IN: `${ACCESS_TOKEN_TTL_SECONDS}s`,
    DB_HOST: "localhost",
    DB_PORT: String(PORTS.postgres),
    DB_USERNAME: DB.user,
    DB_PASSWORD: DB.password,
    DB_NAME: DB.name,
    CORS_ORIGINS: URLS.frontend,
    THROTTLE_LIMIT: "10000",
    CLOUDINARY_CLOUD_NAME: "e2e",
    CLOUDINARY_API_KEY: "e2e-key",
    CLOUDINARY_API_SECRET: "e2e-secret",
    CLOUDINARY_URL: `cloudinary://e2e-key:e2e-secret@e2e?upload_prefix=${URLS.cloudinary}`,
    SWAGGER_ENABLED: "false",
};
