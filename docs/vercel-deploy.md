# Vercel Deployment Readiness — Bloomify AI

Status: **belum deploy.** Dokumen ini ialah senarai semak, bukan bukti deployment.

---

## 1. Tetapan projek Vercel

| Tetapan | Nilai |
|---|---|
| Repository | `https://github.com/dyaperi/bloomify-ai.git` (private) |
| Production branch | `main` |
| **Root Directory** | `frontend` |
| Framework Preset | **Other** |
| Build Command | (kosong) |
| Output Directory | (kosong — sama dengan root) |
| Install Command | (kosong) |
| Node version | tidak berkaitan (static) |

`frontend/vercel.json` sudah mengandungi header keselamatan, `cleanUrls` dan cache aset.

---

## 2. Kenapa Root Directory = `frontend`

Yang **tidak** boleh dihantar ke awam:

- `docs/` — log implementasi, pelan WF01, kredit imej, panduan import n8n
- `n8n/workflows/` — definisi workflow
- `n8n/data-tables/` — skema pangkalan data
- `.env.example`

Kalau Vercel diserve dari root repo, semua fail di atas menjadi URL awam.

---

## 3. Header keselamatan (dalam `frontend/vercel.json`)

| Header | Nilai |
|---|---|
| `Content-Security-Policy` | `default-src 'self'` … `script-src 'self' https://cdn.jsdelivr.net` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | geolocation, microphone, camera dimatikan |

**Nota CSP:** `script-src` membenarkan `cdn.jsdelivr.net` kerana `js/auth-service.js`
mengimport SDK Supabase dari CDN. Jika SDK dibundel secara tempatan, buang kebenaran itu.
`style-src` memerlukan `'unsafe-inline'` kerana gaya inline digunakan pada beberapa elemen.

---

## 4. Supabase — Site URL & Redirect

Dalam Supabase Dashboard → **Authentication → URL Configuration**:

| Tetapan | Nilai |
|---|---|
| Site URL | `https://<projek>.vercel.app` |
| Redirect URLs | `https://<projek>.vercel.app/customer/login.html` |
| | `https://<projek>.vercel.app/customer/redirect.html` |
| | `http://localhost:5500/customer/login.html` (pembangunan) |
| | `http://127.0.0.1:5500/**` (Live Server) |

E-mel pengesahan dan reset kata laluan akan gagal jika URL ini tidak didaftarkan.

---

## 5. Konfigurasi frontend

`frontend/js/config.js` — isi **hanya** nilai awam:

```js
window.BLOOMIFY_CONFIG = {
  apiBase: "https://n8n.demoappchat.com/webhook",   // asas webhook
  supabaseUrl: "https://<projek>.supabase.co",
  supabasePublishableKey: "<publishable key>",      // awam — bukan service_role
  ...
};
```

**Jangan sekali-kali** letak `service_role`, kunci Gemini, kunci DeepSeek atau token WhatsApp
dalam fail ini.

---

## 6. CORS pada n8n

Setiap webhook menggunakan `headerAuth`. Untuk pelayar Vercel:

1. Dalam nod Webhook → **Options → Allowed Origins (CORS)**, tetapkan
   `https://<projek>.vercel.app` (bukan `*`).
2. CORS **bukan** pengesahan — token tetap disahkan oleh WF01.
3. Jika preflight gagal, semak sama ada n8n membalas `OPTIONS`.

---

## 7. Semakan sebelum deploy

| # | Semakan | Cara |
|---|---|---|
| 1 | Tiada dokumen dalam `frontend/` | `ls frontend` |
| 2 | Tiada secret | `grep -r "service_role\|AIza\|sk-" frontend/` |
| 3 | Semua pautan dalaman 200 | curl setiap `href="/…"` |
| 4 | `robots.txt` menyekat `/seller/` | semak fail |
| 5 | Header CSP tidak menyekat Google Fonts | buka DevTools → Console |
| 6 | `config.js` kosong atau nilai awam sahaja | semak fail |
| 7 | Ujian 390 / 768 / 1440 | DevTools responsive |

---

## 8. Selepas deploy

1. Uji `https://<projek>.vercel.app/` dan setiap halaman pelanggan
2. Uji `/seller/dashboard.html` — mesti `X-Robots-Tag: noindex`
3. Sahkan `docs/` dan `n8n/` **tidak** boleh diakses (cuba `/docs/implementation-log.md` → 404)
4. Daftar akaun ujian → sahkan e-mel → log masuk
5. Uji satu pesanan hujung-ke-hujung dengan data sintetik

---

## 9. Yang belum sedia untuk produksi

| Perkara | Status |
|---|---|
| Supabase URL + publishable key | **Belum diterima** |
| n8n workflow | Dijana, **belum diimport** |
| Data Table | **Belum dicipta** |
| Gemini/DeepSeek | **Belum diuji** |
| Domain tersuai | Tiada |
| Backup & pemulihan | Belum dirancang |
| Dasar privasi & terma | Belum disediakan |
