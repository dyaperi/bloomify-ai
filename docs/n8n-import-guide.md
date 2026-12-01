# Panduan Import n8n — Bloomify AI

**Semua workflow belum diuji.** Ikut urutan ini; jangan anggap ia berfungsi sehingga anda
melihat execution yang berjaya sendiri.

---

## 1. Persediaan awal

| Item | Nilai |
|---|---|
| Instans | `https://n8n.demoappchat.com` |
| Folder | `Bloomify AI` (`poXAWVawHdQqPtK3`) |
| Project | personal (`3sIKk0pglILvnkXs`) |
| Environment variable baharu | `SUPABASE_URL = https://<projek>.supabase.co` |

Jangan sentuh folder `Bahagian II - Hermes Agentic Development` (workflow workshop).

---

## 2. Cipta Data Table (17 jadual)

Sumber: `n8n/data-tables/schema.json`.

Untuk setiap entri dalam `tables`:

1. n8n → **Data Tables** → **Create Data Table**
2. Nama: ikut `name` (contoh `Bloomify_flowers`)
3. Tambah lajur mengikut `columns`, dengan jenis yang dipetakan:

| Jenis dalam skema | Jenis Data Table n8n |
|---|---|
| `string` | String |
| `number` | Number |
| `boolean` | Boolean |

4. Selepas dicipta, salin **ID** jadual (bukan nama).

> **Nota:** Data Table n8n menyimpan semua lajur teks sebagai string. Untuk jumlah wang,
> simpan **integer sen** dalam lajur `number` dan jangan gunakan titik perpuluhan.

### Jadual yang mesti ada dahulu

`Bloomify_flowers` · `Bloomify_designs` · `Bloomify_orders` · `Bloomify_quotations` ·
`Bloomify_payments` · `Bloomify_receipts` · `Bloomify_notifications`

Baki 10 jadual boleh dicipta kemudian tanpa menyekat ujian awal.

---

## 3. Ganti placeholder

Setiap fail workflow mengandungi token berikut. Ganti dengan nilai sebenar sebelum import.

| Placeholder | Ganti dengan |
|---|---|
| `BLOOMIFY_TABLE_FLOWERS` | ID Data Table `Bloomify_flowers` |
| `BLOOMIFY_TABLE_ORDERS` | ID Data Table `Bloomify_orders` |
| `BLOOMIFY_TABLE_QUOTATIONS` | ID Data Table `Bloomify_quotations` |
| `BLOOMIFY_TABLE_PAYMENTS` | ID Data Table `Bloomify_payments` |
| `BLOOMIFY_TABLE_RECEIPTS` | ID Data Table `Bloomify_receipts` |
| `BLOOMIFY_TABLE_NOTIFICATIONS` | ID Data Table `Bloomify_notifications` |
| `BLOOMIFY_WF01_ID` | ID workflow WF01 selepas ia diimport |

**Cara paling mudah:** buka folder `n8n/workflows` dalam VS Code → `Ctrl+Shift+H` →
cari & ganti setiap token merentas semua fail.

---

## 4. Cipta credential

| Nama credential | Jenis | Digunakan oleh |
|---|---|---|
| `Bloomify Webhook Secret` | HTTP Header Auth | Semua webhook (`X-Bloomify-Token`) |
| `DeepSeek account 12` | DeepSeek API | WF04 (sedia ada) |
| `Gemini — Bloomify AI` | Google Gemini / HTTP Header Auth | WF04, WF05, WF12 |
| `Supabase — Bloomify AI` | Supabase API | WF01 (sahkan token) |

Selepas import, buka setiap workflow dan **pilih credential** pada nod yang berkaitan —
n8n akan menandakan nod yang belum mempunyai credential.

---

## 5. Urutan import

1. `WF01-authentication-validation.json` — import dahulu, **jangan aktifkan**
2. Salin ID WF01 → ganti `BLOOMIFY_WF01_ID` dalam fail lain
3. Import workflow lain mengikut susunan nombor
4. Untuk setiap workflow: **Settings → Error Workflow** (belum dibina — catat sebagai hutang teknikal)

---

## 6. Ujian pertama (murah, tiada kos AI)

| Langkah | Workflow | Jangkaan |
|---|---|---|
| 1 | WF02 | `GET /bloomify/catalogue` → 200 dengan senarai kosong jika jadual kosong |
| 2 | WF01 | Token tidak sah → `success:false`, `AUTH_INVALID_TOKEN` |
| 3 | WF06 | `items: []` → 400 `BAD_REQUEST` |
| 4 | WF08 | Tanpa `request_id` → 400 |
| 5 | WF15 | Peralihan tidak sah → 400 `INVALID_TRANSITION` |

**Jangan uji WF04, WF05, WF12 dahulu** — ketiga-tiganya memanggil API berbayar.
Dapatkan kelulusan pemilik projek sebelum sebarang panggilan Gemini/DeepSeek.

---

## 7. Perkara yang belum disahkan

- Bentuk sebenar respons `GET /auth/v1/user` — WF01 menganggap `app_metadata.role` wujud.
- Nama lajur sebenar dalam Data Table selepas dicipta melalui UI.
- Sama ada instans membenarkan `$env.SUPABASE_URL` (sesetengah konfigurasi menyekat env).
- Kadar had webhook instans.
- Sama ada nod `dataTable` typeVersion 1.1 menyokong operasi `update` dengan kunci padanan.

Setiap satu mesti disahkan semasa import pertama, bukan diandaikan.

---

## 8. Jika MCP pulih

Workflow boleh diimport melalui MCP dan bukannya UI:

```
mcp__n8n_official__create_workflow  (nama + nodes + connections)
```

Selepas itu jalankan WF02 sebagai ujian asap. Jangan aktifkan workflow yang memanggil
API berbayar tanpa kelulusan.
