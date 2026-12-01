/* ============================================================
   Bloomify AI — proksi n8n (Vercel Serverless Function)
   ------------------------------------------------------------
   Satu-satunya tempat BLOOMIFY_WEBHOOK_SECRET berada.

   Laluan fail: frontend/api/n8n/[...path].js
   Permintaan:  POST /api/n8n/bloomify/orders/create
   Diteruskan:  POST {N8N_BASE_URL}/webhook/bloomify/orders/create

   Kunci TIDAK PERNAH sampai ke pelayar. `access_token` pengguna
   dihantar dalam badan oleh api.js dan diteruskan tanpa diubah.
   ============================================================ */

const ALLOWED = new Set(["GET", "POST"]);

export default async function handler(req, res) {
  if (!ALLOWED.has(req.method)) {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ success: false, error: { code: "METHOD_NOT_ALLOWED" } });
  }

  const base = process.env.N8N_BASE_URL;
  const secret = process.env.BLOOMIFY_WEBHOOK_SECRET;

  if (!base || !secret) {
    return res.status(503).json({
      success: false,
      error: { code: "PROXY_UNCONFIGURED", message: "Proksi belum dikonfigurasikan." }
    });
  }

  const parts = req.query.path;
  const path = Array.isArray(parts) ? parts.join("/") : (parts || "");
  if (!path.startsWith("bloomify/")) {
    return res.status(400).json({ success: false, error: { code: "BAD_PATH" } });
  }

  const qs = new URLSearchParams(req.query);
  qs.delete("path");
  const url = `${base.replace(/\/$/, "")}/webhook/${path}${qs.toString() ? "?" + qs : ""}`;

  const headers = { "X-Bloomify-Token": secret, "Content-Type": "application/json" };
  const init = { method: req.method, headers };

  if (req.method === "POST") {
    init.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  }

  try {
    const upstream = await fetch(url, init);
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", "application/json");
    return res.send(text || "{}");
  } catch (e) {
    return res.status(502).json({
      success: false,
      error: { code: "UPSTREAM_UNREACHABLE", message: "n8n tidak dapat dihubungi." }
    });
  }
}
