# Bloomify AI

**AI-Powered Bouquet Design & Order Management System**
*Visualise. Customise. Order.*

Sistem reka bentuk bouquet berkuasa AI dan pengurusan pesanan untuk perniagaan bouquet custom satu-florist (small/home-based).

> **Status projek:** Project initialisation sahaja. Tiada workflow, Data Table, backend atau frontend dibina lagi.
> Rujukan keperluan utama: Hermes skill `bloomify-ai` (`references/solution-blueprint.md`).

---

## Struktur projek

```
bloomify-ai/
├── customer/          Halaman HTML pelanggan (multi-page)
├── seller/            login.html, dashboard.html (seller)
├── css/               global.css, customer.css, seller.css, responsive.css
├── js/                config.js, api.js, auth.js, customise.js, design.js,
│                      orders.js, payment.js, tracking.js, seller.js, notifications.js
├── assets/
│   ├── images/
│   ├── icons/
│   └── logo/
├── n8n/
│   ├── workflows/     Export workflow (TANPA secret)
│   └── data-tables/   Skema & definisi Data Table
├── docs/              implementation-log.md & dokumen projek
├── .gitignore
└── README.md
```

Folder ini dicipta berdasarkan `references/frontend-design.md`.

---

## Prinsip keselamatan (ringkas)

- Tiada secret dalam `config.js` atau mana-mana aset statik — frontend hanya guna Supabase **publishable key**.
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
| 2 | Data/auth foundation | ⏸ Belum mula — menunggu Supabase |
| 3 | Catalogue/pricing/design | ⏸ Belum mula — menunggu Gemini |
| 4 | Orders/quotes | ⏸ Belum mula |
| 5 | Payments/fulfilment | ⏸ Belum mula |
| 6 | Frontend | ⏸ Belum mula |
| 7 | Notifications/settings | ⏸ Belum mula |
| 8 | E2E/security test & deploy | ⏸ Belum mula |

Butiran penuh: `docs/implementation-log.md`.
