// Pelayan dev tempatan: fail statik + /api tanpa Vercel login.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));          // .../bloomify-ai/scripts/
const ROOT = join(HERE, "..", "frontend");                          // .../bloomify-ai/frontend
const PORT = Number(process.env.PORT || 3000);

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8" };

const generate = (await import("../frontend/api/design/generate.js")).default;

function wrap(res) {
  return {
    statusCode: 200, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.headers["Content-Type"] = "application/json";
              res.writeHead(this.statusCode, this.headers); res.end(JSON.stringify(b)); },
    send(t) { res.writeHead(this.statusCode, this.headers); res.end(t); }
  };
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (url.pathname === "/api/design/generate") {
    let body = "";
    for await (const c of req) { body += c; if (body.length > 2e5) { res.writeHead(413); return res.end(); } }
    req.body = body;
    const r = wrap(res);
    try { await generate(req, r); }
    catch (e) { r.status(500).json({ success: false, error: { code: "DEV_ERROR", message: String(e) } }); }
    return;
  }

  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = normalize(join(ROOT, p));

  if (!file.toLowerCase().startsWith(ROOT.toLowerCase() + sep.toLowerCase()) && file.toLowerCase() !== ROOT.toLowerCase()) {
    res.writeHead(403); return res.end("Forbidden");
  }
  try {
    const s = await stat(file);
    const target = s.isDirectory() ? join(file, "index.html") : file;
    res.writeHead(200, { "Content-Type": MIME[extname(target).toLowerCase()] || "application/octet-stream" });
    res.end(await readFile(target));
  } catch {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end("<h1>404 — tidak dijumpai</h1><p><a href='/'>Kembali</a></p>");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`dev http://127.0.0.1:${PORT} -> ${ROOT}`));
