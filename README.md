# Bloomify AI

**AI-Powered Bouquet Design & Order Management System**
*Visualise. Customise. Order.*

Sistem reka bentuk bouquet berkuasa AI dan pengurusan pesanan untuk perniagaan bouquet custom satu-florist (small/home-based).

> **Status projek:** Project initialisation selesai. Tiada workflow, Data Table, backend atau frontend code dibina lagi.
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
├── frontend/               ← Vercel Root Directory — SATU-SATUNYA laluan yang di-deploy
│   ├── customer/           Halaman HTML pelanggan
│   ├── seller/             login.html, dashboard.html
│   ├── css/                global.css, customer.css, seller.css, responsive.css
│   ├── js/                 config.js, api.js, auth.js, customise.js, design.js,
│   │                       orders.js, payment.js, tracking.js, seller.js, notifications.js
│   └── assets/             images/, icons/, logo/
├── n8n/
│   ├── workflows/          Export JSON workflow (TANPA secret)
│   └── data-tables/        Skema Data Table
├── docs/                   Dokumentasi dalaman + implementation log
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

## Peringkat pembangunan

| Fasa | Skop | Status |
|---|---|---|
| 1 | Read-only audit | ✅ Selesai |
| 1.5 | Project initialisation | ✅ Selesai |
| — | Konfigurasi Google Gemini API & Supabase | ⏸ Menunggu verifikasi MCP |
| 2 | Data/auth foundation (real Supabase Auth — tiada mock) | ⏸ Belum mula |
| 3 | Catalogue/pricing/design | ⏸ Belum mula |
| 4 | Orders/quotes | ⏸ Belum mula |
| 5 | Payments/fulfilment | ⏸ Belum mula |
| 6 | Frontend | 🟡 **Landing page siap** — halaman lain belum |
| 7 | Notifications/settings | ⏸ Belum mula |
| 8 | E2E/security test, GitHub repo & Vercel deploy | ⏸ Belum mula |

**Nota:** tiada mock authentication. `WF01 Authentication Validation` hanya dibina selepas Supabase Authentication sebenar dikonfigurasikan.

Butiran penuh: `docs/implementation-log.md`.
