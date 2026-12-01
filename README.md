# Bloomify AI

**AI-Powered Bouquet Design & Order Management System**
*Visualise. Customise. Order.*

Sistem reka bentuk bouquet berkuasa AI dan pengurusan pesanan untuk perniagaan bouquet custom satu-florist (small/home-based).

> **Status projek:** Frontend pelanggan siap (13 halaman). Backend n8n, Supabase Auth dan Gemini belum disambung — semua tindakan yang memerlukan backend dilaporkan secara jujur, tiada kejayaan palsu.
> Rujukan keperluan utama: Hermes skill `bloomify-ai` (`references/solution-blueprint.md`).

---

## Toolchain (diluluskan)

| Peranan | Alat |
|---|---|
| Development agent | Hermes |
| Code editor | Visual Studio Code |
| Local testing | VS Code Live Server |
| Version control | Git |
| Source repository | GitHub — **private**, satu repository |
| Frontend hosting | **Vercel** *(menggantikan Netlify)* |
| Backend | Existing n8n instance (`https://n8n.demoappchat.com`) |
| Authentication & storage | Supabase |

---

## Struktur repository

```
bloomify-ai/
├── frontend/                    ← Vercel Root Directory — satu-satunya laluan di-deploy
│   ├── index.html               Landing page
│   ├── customer/                katalog, bouquet, studio, login, register,
│   │                            reka-saya, checkout, sebut-harga, bayaran,
│   │                            jejak, sejarah, profil, notifikasi
│   ├── seller/                  login.html, dashboard.html (12 seksyen)
│   ├── css/                     global.css, customer.css, responsive.css
│   ├── js/                      config, api, ui, cards, data-source,
│   │                            auth-service (ESM), auth-guard,
│   │                            seller-data, seller, page-*.js
│   └── assets/                  images/, icons/, logo/
├── n8n/
│   ├── workflows/               16 workflow importable (BELUM diimport)
│   ├── data-tables/             Skema 17 jadual
│   └── manifest.json            Indeks workflow + status
├── docs/                        implementation log, pelan WF01, kredit imej
├── .env.example
├── .gitignore
└── README.md
```

### Sempadan deploy — penting

Vercel **mesti** dikonfigurasi dengan **Root Directory = `frontend/`**.

Sebabnya: `docs/`, `n8n/workflows/` dan `n8n/data-tables/` mengandungi dokumentasi dalaman, export workflow dan skema — kesemuanya tidak boleh dicapai secara awam. Jika Vercel diserve dari root repository, semua fail itu menjadi URL awam.

Peraturan yang mesti dipatuhi:
- Jangan letak dokumentasi, export, skema, `.env` atau nota dalaman di dalam `frontend/`
- Jangan konfigurasi Vercel untuk serve repository root
- Tiada framework preset — ini static site (preset **Other**, tiada build command, output = root `frontend/`)

### Local testing

Buka `frontend/` (bukan root repo) dengan **VS Code Live Server**, supaya relative path sama seperti production.

---

## Satu repository untuk semua

Repository ini menyimpan **kesemuanya**: source code frontend, export JSON workflow n8n (selepas disanitasi), skema Data Table, dokumentasi dan implementation log.

**Sanitasi sebelum commit:** export workflow hanya boleh di-commit selepas credential ID/nama, webhook ID, token dan data ujian peribadi dibuang. Export menyimpan struktur node dan connection — bukan nilai secret.

Struktur folder mengikut `references/frontend-design.md`.

---

## Prinsip keselamatan (ringkas)

- Tiada secret dalam `config.js` atau mana-mana aset statik — frontend hanya guna Supabase **publishable key**
- Imej katalog ialah **stok berlesen (imej konsep)**, bukan produk florist sebenar — kredit di `docs/image-credits.md`.
- `.env` dan fail credential **tidak** masuk Git (lihat `.gitignore`).
- Data sintetik sahaja sehingga kebenaran memproses data pelanggan sebenar disahkan.
- Wang disimpan sebagai **integer sen**; tarikh ISO 8601; zon waktu `Asia/Kuala_Lumpur`.
- AI tidak boleh menentukan harga, permission atau status bayaran.

Rujuk `references/security-rules.md` dalam skill untuk senarai penuh.

---

## Status integrasi

| Lapisan | Status |
|---|---|
| Frontend pelanggan | ✅ 13 halaman |
| Seller dashboard | ✅ 12 seksyen (satu halaman dinamik) |
| Supabase Auth (modul) | 🟡 Ditulis, **belum diuji** — kunci belum diterima |
| n8n workflows | 🟡 16 fail dijana, **belum diimport/diuji** |
| Gemini / DeepSeek | ❌ Tiada panggilan dibuat |
| Data contoh | ✅ `js/sample-data.js` (dilabel jelas) |
| Kontrak API | ✅ Didokumenkan dalam `js/api.js` |
| Supabase Auth | ❌ Belum dikonfigurasi — borang mengesahkan format sahaja |
| n8n workflows | ❌ Belum dibina |
| Gemini image generation | ❌ Belum disambung — tiada imej dijana |
| Vercel deploy | ❌ Belum |

**Prinsip:** tiada respons API palsu. `BloomifyAPI.call()` menolak dengan kod
`NOT_CONFIGURED` apabila backend belum sedia, dan setiap UI yang bergantung padanya
memaparkan notis yang jelas.

## Peringkat pembangunan

| Fasa | Skop | Status |
|---|---|---|
| 1 | Read-only audit | ✅ Selesai |
| 1.5 | Project initialisation | ✅ Selesai |
| — | Konfigurasi Google Gemini API & Supabase | ⏸ Menunggu verifikasi MCP |
| 2 | Data/auth foundation (real Supabase Auth — tiada mock) | 🟡 Modul siap, menunggu kunci |
| 3 | Catalogue/pricing/design | ⏸ Belum mula |
| 4 | Orders/quotes | ⏸ Belum mula |
| 5 | Payments/fulfilment | ⏸ Belum mula |
| 6 | Frontend pelanggan + penjual | 🟡 **Siap, 25 halaman/seksyen** — backend belum disambung |
| 7 | Notifications/settings | ⏸ Belum mula |
| 8 | E2E/security test, GitHub repo & Vercel deploy | ⏸ Belum mula |

**Nota:** tiada mock authentication. `WF01 Authentication Validation` hanya dibina selepas Supabase Authentication sebenar dikonfigurasikan.

Butiran penuh: `docs/implementation-log.md`.
