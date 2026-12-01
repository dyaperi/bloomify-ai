# Prototaip Demo — AI Bouquet Designer

## Apa yang berfungsi (sebenar)

| Ciri | Mekanisme |
|---|---|
| Supabase auth | Daftar, log masuk, sesi, RLS (25 ujian lulus) |
| Pemilihan bunga, palet, majlis, saiz, bajet, nota | `/customer/studio.html` |
| Anggaran harga | Dikira di **server** daripada katalog (AI tidak menetapkan harga) |
| Penjanaan imej | `POST /api/design/generate` → Gemini 2.5 Flash Image |
| Deskripsi bouquet | Templat deterministik daripada pilihan sebenar |
| Kuota | 3 penjanaan / 24 jam / pengguna, gagal tertutup |

## Rahsia

| Nama | Lokasi | Untuk |
|---|---|---|
| `GEMINI_API_KEY` | Vercel env / `.env` tempatan | Penjanaan imej |
| Publishable Supabase | `frontend/js/config.js` | Awam (disengajakan) |

Kunci tidak pernah masuk ke JavaScript.

## Manual yang perlu anda buat (2)

1. **Jalankan `docs/ai-quota-setup.sql`** di Supabase SQL Editor (kuota).
   Tanpa ini, penjanaan disekat dengan mesej jelas — bukan caj tanpa had.

2. **Tetapkan `GEMINI_API_KEY`** dalam `C:\Users\My Pc\AppData\Local\hermes\.env`
   (untuk ujian tempatan) dan dalam Vercel → Settings → Environment Variables.

## Ujian tempatan

Live Server biasa **tidak** menjalankan `/api/*`. Untuk demo tempatan dengan AI:

```bash
cd bloomify-ai
npx vercel dev          # menyediakan /api/design/generate + frontend
```

Atau: `vercel deploy` (perlu kelulusan anda).

## Simulasi vs sebenar

| Halaman | Status |
|---|---|
| Studio AI | **Sebenar** (Gemini, kuota, harga server) |
| Katalog | Data contoh setempat (6 bunga) |
| Checkout, bayaran, jejak pesanan | **Simulasi** — dilabel jelas |
| Dashboard penjual | **Simulasi** — data contoh |

## Ditangguhkan

WhatsApp, pengesahan bayaran automatik, pengurusan penghantaran, 16 workflow n8n
(kekal, tidak aktif, tidak diubah), 17 Data Table (kekal).
