/** Reads a positive page number from the URL, falling back to 1 for anything invalid. */
export function readPage(params: URLSearchParams): number {
    const page = Number(params.get("page"));
    return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Returns a copy of `params` with `updates` applied; empty values remove the key. */
export function withParams(
    params: URLSearchParams,
    updates: Record<string, string | number | null | undefined>,
): URLSearchParams {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(updates)) {
        if (
            value === null ||
            value === undefined ||
            value === "" ||
            (key === "page" && value === 1)
        ) {
            next.delete(key);
        } else {
            next.set(key, String(value));
        }
    }
    return next;
}
