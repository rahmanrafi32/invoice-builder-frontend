/**
 * Starts the backend for the end-to-end tests (run by Playwright as a web server):
 * a throwaway PostgreSQL in Docker, the backend's migrations, then the backend itself.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { BACKEND_DIR, DB, DB_CONTAINER, PORTS, STATE_DIR, backendEnv } from "./stack.ts";

const run = (command: string, args: string[], cwd?: string) =>
    execFileSync(command, args, { stdio: "pipe", encoding: "utf8", cwd });

if (!existsSync(resolve(BACKEND_DIR, "dist/main.js"))) {
    throw new Error(`Build the backend first: (cd ${BACKEND_DIR} && npm run build)`);
}

// Only the variables below configure the backend: no .env file, no inherited DB settings.
for (const key of Object.keys(process.env)) {
    if (/^(DB_|DATABASE_|JWT_|CLOUDINARY_|CORS_|THROTTLE_|PDF_)/.test(key)) delete process.env[key];
}
Object.assign(process.env, backendEnv);
mkdirSync(STATE_DIR, { recursive: true });
process.chdir(STATE_DIR);

try {
    run("docker", ["rm", "-f", DB_CONTAINER]);
} catch {
    // not running
}
run("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    DB_CONTAINER,
    "-e",
    `POSTGRES_USER=${DB.user}`,
    "-e",
    `POSTGRES_PASSWORD=${DB.password}`,
    "-e",
    `POSTGRES_DB=${DB.name}`,
    "-p",
    `${PORTS.postgres}:5432`,
    "postgres:16-alpine",
]);

const deadline = Date.now() + 60_000;
for (;;) {
    try {
        run("docker", [
            "exec",
            DB_CONTAINER,
            "pg_isready",
            "-h",
            "127.0.0.1",
            "-U",
            DB.user,
            "-d",
            DB.name,
        ]);
        break;
    } catch (error) {
        if (Date.now() > deadline) throw error;
        await new Promise((r) => setTimeout(r, 500));
    }
}

run(process.execPath, [
    resolve(BACKEND_DIR, "node_modules/typeorm/cli.js"),
    "migration:run",
    "-d",
    resolve(BACKEND_DIR, "dist/database/data-source.js"),
]);
console.log("database ready, starting backend");

// On SIGTERM the backend closes its connections (enableShutdownHooks) and re-raises the
// signal; exit on that second signal (or after 10s), then remove the database.
// E2E_KEEP_DB=1 keeps it for debugging.
let signals = 0;
process.on("SIGTERM", () => {
    if (++signals > 1) process.exit(0);
    setTimeout(() => process.exit(0), 10_000).unref();
});
process.on("exit", () => {
    if (process.env.E2E_KEEP_DB) return;
    try {
        execFileSync("docker", ["rm", "-f", DB_CONTAINER], { stdio: "ignore" });
    } catch {
        // already gone
    }
});

await import(pathToFileURL(resolve(BACKEND_DIR, "dist/main.js")).href);
