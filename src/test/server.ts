import { setupServer } from "msw/node";

/** API mock for tests: add handlers per test with `server.use(...)`. */
export const server = setupServer();

export const API = "http://api.test";
