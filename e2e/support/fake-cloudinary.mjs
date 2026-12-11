/**
 * Minimal stand-in for the Cloudinary API used by the backend during end-to-end tests:
 * private raw uploads, deletes and signed (expiring) downloads. Files are kept in memory.
 * The backend is pointed here with CLOUDINARY_URL=cloudinary://k:s@cloud?upload_prefix=http://...
 */
import { createServer } from "node:http";

const port = Number(process.env.FAKE_CLOUDINARY_PORT ?? 9998);
const files = new Map();

async function formData(req) {
    const request = new Request(`http://localhost${req.url}`, {
        method: req.method,
        headers: req.headers,
        body: req,
        duplex: "half",
    });
    return request.formData();
}

function json(res, status, body) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
}

createServer(async (req, res) => {
    try {
        const url = new URL(req.url, `http://localhost:${port}`);
        const [, , cloud, resourceType, action] = url.pathname.split("/"); // /v1_1/:cloud/:type/:action

        if (url.pathname === "/health") return json(res, 200, { files: files.size });

        if (req.method === "POST" && action === "upload") {
            const form = await formData(req);
            const file = form.get("file");
            const format = form.get("format");
            const id = [form.get("folder"), form.get("public_id")].filter(Boolean).join("/");
            const publicId = format ? `${id}.${format}` : id;
            if (files.has(publicId) && form.get("overwrite") === "false") {
                return json(res, 200, { public_id: publicId, existing: true });
            }
            files.set(publicId, {
                bytes: Buffer.from(await file.arrayBuffer()),
                type: form.get("type") ?? "upload",
            });
            return json(res, 200, {
                public_id: publicId,
                resource_type: resourceType,
                type: form.get("type") ?? "upload",
                secure_url: `http://localhost:${port}/${cloud}/${resourceType}/upload/${publicId}`,
            });
        }

        if (req.method === "POST" && action === "destroy") {
            const form = await formData(req);
            const existed = files.delete(form.get("public_id"));
            return json(res, 200, { result: existed ? "ok" : "not found" });
        }

        if (req.method === "GET" && action === "download") {
            const expiresAt = Number(url.searchParams.get("expires_at"));
            if (expiresAt && expiresAt * 1000 < Date.now()) {
                return json(res, 401, { error: { message: "Link expired" } });
            }
            const file = files.get(url.searchParams.get("public_id"));
            if (!file) return json(res, 404, { error: { message: "Resource not found" } });
            const disposition =
                url.searchParams.get("attachment") === "true" ? "attachment" : "inline";
            res.writeHead(200, {
                "Content-Type": "application/pdf",
                "Content-Disposition": `${disposition}; filename="file.pdf"`,
                "Content-Length": file.bytes.length,
            });
            return res.end(file.bytes);
        }

        json(res, 404, { error: { message: `Not implemented: ${req.method} ${url.pathname}` } });
    } catch (error) {
        json(res, 500, { error: { message: String(error) } });
    }
}).listen(port, () => console.log(`fake cloudinary listening on ${port}`));
