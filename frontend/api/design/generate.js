/* ============================================================
   Bloomify AI — POST /api/design/generate
   Penjanaan imej bouquet dengan Gemini (server-side).

   Keselamatan:
   - GEMINI_API_KEY hanya dalam process.env (tidak pernah ke pelayar)
   - Token Supabase pengguna disahkan pada setiap permintaan
   - Kuota harian per pengguna; gagal TERTUTUP jika kuota tidak dapat disemak
   - Input disahkan; harga dikira di server daripada katalog (AI tidak menetapkan harga)
   ============================================================ */

const SUPA = "https://zjhxktwhlrbvcgmbxfff.supabase.co";
const PUBLISHABLE = "sb_publishable_ysNMx5ouFhttnwmBo-cG5A_S_wdGHXr";
const MODEL = "gemini-2.5-flash-image";
const DAILY_LIMIT = 3;          // per pengguna
const MAX_BODY = 8 * 1024;
const IP_WINDOW_MS = 36e5;
const IP_LIMIT = 15;

const ipHits = new Map();
function ipAllowed(ip) {
  const now = Date.now();
  const hits = (ipHits.get(ip) || []).filter(t => now - t < IP_WINDOW_MS);
  if (hits.length >= IP_LIMIT) { ipHits.set(ip, hits); return false; }
  hits.push(now); ipHits.set(ip, hits);
  return true;
}

const CATALOGUE = {
  "flr-rose-cream":     { name: "rose krim",        sen: 650 },
  "flr-lisianthus":     { name: "lisianthus lavender", sen: 480 },
  "flr-eucalyptus":     { name: "eucalyptus sage",  sen: 320 },
  "flr-carnation":      { name: "carnation merah jambu", sen: 450 },
  "flr-ranunculus":     { name: "ranunculus plum",  sen: 720 },
  "flr-babys-breath":   { name: "baby's breath",    sen: 280 }
};
const OCCASIONS = new Set(["Ulang tahun", "Hari Jadi", "Tahniah", "Maaf", "Terima kasih", "Cinta", "Simpati", "Graduasi"]);
const PALETTES = {
  lavender: "soft lavender and cream pastel",
  sage: "sage green and ivory",
  blush: "soft blush pink and cream",
  plum: "deep plum and dusty rose",
  putih: "all-white and ivory"
};

function bad(res, code, msg, status = 400) {
  return res.status(status).json({ success: false, error: { code, message: msg } });
}

function describe(sel) {
  const names = sel.flowers.map(f => `${f.quantity}× ${f.name}`).join(", ");
  return `Bouquet ${sel.occasion.toLowerCase()} dengan ${names}, bernuansa ${sel.paletteLabel}. ` +
         `Dibungkus ${sel.wrap} dan diikat reben ${sel.ribbon}. ` +
         `Saiz ${sel.size}, sesuai untuk bajet ${sel.budget ? "RM " + (sel.budget / 100).toFixed(2) : "terbuka"}.`;
}

function prompt(sel) {
  return `Editorial product photograph of a hand-tied bouquet for ${sel.occasion}. ` +
    `Flowers: ${sel.flowers.map(f => f.name).join(", ")}. ` +
    `Colour palette: ${sel.paletteEnglish}. Wrapping: ${sel.wrap}. Ribbon: ${sel.ribbon}. ` +
    `Size: ${sel.size}. ${sel.notes ? "Customer note: " + sel.notes + ". " : ""}` +
    `Soft window light, cream backdrop, shallow depth of field, luxury florist catalogue style, ` +
    `pastel palette, no text, no watermark, no hands.`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return bad(res, "METHOD_NOT_ALLOWED", "Guna POST.", 405);
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) return bad(res, "AI_UNCONFIGURED", "GEMINI_API_KEY belum ditetapkan.", 503);

  const auth = String(req.headers.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return bad(res, "AUTH_REQUIRED", "Log masuk diperlukan.", 401);

  // 1. Sahkan token dengan Supabase
  let user;
  try {
    const r = await fetc  // Suis kelulusan: penjanaan hidup hanya apabila pemilik membenarkan secara eksplisit.
  if (String(process.env.ALLOW_LIVE_AI || "").toLowerCase() !== "true") {
    return bad(res, "AI_DISABLED", "Penjanaan AI dimatikan. Pemilik perlu menetapkan ALLOW_LIVE_AI=true.", 503);
  }

h(`${SUPA}/auth/v1/user`, {
      headers: { apikey: PUBLISHABLE, Authorization: `Bearer ${token}` }
    });
    if (!r.ok) return bad(res, "AUTH_INVALID", "Sesi tidak sah.", 401);
    user = await r.json();
    if (!user || !user.id) return bad(res, "AUTH_INVALID", "Sesi tidak sah.", 401);
  } catch {
    return bad(res, "AUTH_UNAVAILABLE", "Tidak dapat mengesahkan sesi.", 503);
  }

  // 2. Kuota — SISIP dahulu, kemudian kira.
  //    Ini menutup perlumbaan: N permintaan serentak menyisip N baris, dan hanya
  //    mereka yang kiraan (termasuk baris sendiri) <= had dibenarkan meneruskan.
  let used;
  try {
    const ins = await fetch(`${SUPA}/rest/v1/ai_generations`, {
      method: "POST",
      headers: { apikey: PUBLISHABLE, Authorization: `Bearer ${token}`,
                 "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ user_id: user.id })
    });
    if (!ins.ok) throw new Error("insert " + ins.status);

    const cnt = await fetch(
      `${SUPA}/rest/v1/ai_generations?select=id&user_id=eq.${user.id}` +
      `&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}`,
      { headers: { apikey: PUBLISHABLE, Authorization: `Bearer ${token}`, Prefer: "count=exact" } }
    );
    if (!cnt.ok) throw new Error("count " + cnt.status);
    used = Number((cnt.headers.get("content-range") || "0/0").split("/")[1] || 0);
  } catch (e) {
    return bad(res, "QUOTA_UNAVAILABLE", "Kuota tidak dapat disemak — penjanaan disekat untuk keselamatan kos.", 503);
  }
  if (used > DAILY_LIMIT) {
    return bad(res, "QUOTA_EXCEEDED", `Had harian ${DAILY_LIMIT} penjanaan dicapai.`, 429);
  }

  // 2b. Had kadar per IP (pertahanan berlapis, per instance)
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (!ipAllowed(ip)) return bad(res, "RATE_LIMITED", "Terlalu banyak permintaan. Cuba sebentar lagi.", 429);

  // 3. Sahkan input
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const raw = Array.isArray(body.flowers) ? body.flowers : [];
  if (!raw.length) return bad(res, "NO_FLOWERS", "Pilih sekurang-kurangnya satu bunga.");
  if (raw.length > 6) return bad(res, "TOO_MANY_FLOWERS", "Maksimum 6 jenis bunga.");
  if (JSON.stringify(body).length > MAX_BODY) return bad(res, "BODY_TOO_LARGE", "Permintaan terlalu besar.");

  const flowers = raw.map(f => {
    const c = CATALOGUE[f.id];
    const q = Math.max(1, Math.min(24, Number(f.quantity) || 1));
    return c ? { id: f.id, name: c.name, unit: c.sen, quantity: q } : null;
  }).filter(Boolean);
  if (!flowers.length) return bad(res, "BAD_FLOWERS", "Bunga tidak dikenali.");

  const occasion = OCCASIONS.has(body.occasion) ? body.occasion : "Ulang tahun";
  const paletteKey = PALETTES[body.palette] ? body.palette : "lavender";
  const notes = String(body.notes || "").slice(0, 300);
  const budget = Number.isInteger(body.budget) ? Math.min(100000, Math.max(0, body.budget)) : null;

  const sel = {
    occasion, flowers, notes, budget,
    paletteLabel: paletteKey,
    paletteEnglish: PALETTES[paletteKey],
    wrap: String(body.wrap || "kertas kraf").slice(0, 40),
    ribbon: String(body.ribbon || "satin").slice(0, 30),
    size: ["S", "M", "L"].includes(body.size) ? body.size : "M"
  };

  const subtotal = flowers.reduce((n, f) => n + f.unit * f.quantity, 0);
  const sizeAdd = sel.size === "S" ? 0 : sel.size === "M" ? 1500 : 3000;
  const total = subtotal + sizeAdd;

  // 4. Gemini
  let image = null, note = null;
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt(sel) }] }],
          generationConfig: { responseModalities: ["IMAGE"] }
        })
      }
    );
    const data = await r.json();
    if (!r.ok) return bad(res, "AI_ERROR", data?.error?.message || "Gemini menolak permintaan.", 502);
    const part = data?.candidates?.[0]?.content?.parts?.find(p => p.inlineData || p.inline_data);
    const blob = part?.inlineData || part?.inline_data;
    if (blob) image = `data:${blob.mimeType || blob.mime_type};base64,${blob.data}`;
    else note = "Model tidak memulangkan imej.";
  } catch {
    return bad(res, "AI_UNREACHABLE", "Gemini tidak dapat dihubungi.", 502);
  }

  return res.status(200).json({
    success: true,
    image,
    note,
    description: describe(sel),
    estimate: { subtotal_sen: subtotal, size_add_sen: sizeAdd, total_sen: total,
                disclaimer: "Anggaran contoh — florist mengesahkan harga akhir." },
    quota: { used: used + 1, limit: DAILY_LIMIT }
  });
}
