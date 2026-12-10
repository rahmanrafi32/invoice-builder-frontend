import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import axios from "axios";
import { server } from "./server";
import { sessionStore } from "@/lib/session";

// jsdom's XMLHttpRequest enforces CORS (preflights to the mock API); Node's fetch does not.
// Set before any module creates an axios instance.
axios.defaults.adapter = "fetch";

// APIs jsdom does not implement but Radix UI / next-themes use.
Object.assign(Element.prototype, {
    hasPointerCapture: () => false,
    releasePointerCapture: () => undefined,
    setPointerCapture: () => undefined,
    scrollIntoView: () => undefined,
});
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};
window.matchMedia ??= vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
}));

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
    cleanup();
    server.resetHandlers();
    localStorage.clear();
    sessionStore.reload();
});
afterAll(() => server.close());
