# Panduan Import n8n — Bloomify AI

> **STATUS: TELAH DILAKSANAKAN pada 1 Disember 2026 melalui Public REST API.**
> 17 Data Table dicipta, 16 workflow diimport (semua **tidak aktif**).
> Panduan ini kekal sebagai rujukan untuk credential dan pengesahan.
>
> **Folder:** Public API tidak membenarkan penempatan folder (`/api/v1/projects`
> → 403). Workflow diimport di peringkat atas. Pindahkan ke folder `Bloomify AI`
> secara manual jika perlu — kerja UI, ~1 minit.

**Semua workflow belum diuji.** Ikut urutan ini; jangan anggap ia berfungsi sehingga anda
melihat execution yang berjaya sendiri.

---

## 0. Cara terpantas — satu perintah (disyorkan)

`scripts/n8n_apply.py` melakukan langkah 2, 3, 4 dan 5 di bawah sekali gus, dengan
pengesahan baca-semula dan tanpa pertindihan. Ia membaca kunci daripada persekitaran
sahaja dan tidak pernah mencetaknya.

```bash
export N8N_BASE_URL="https://n8n.demoappchat.com"
export N8N_API_KEY="..."          # jangan tampal dalam sembang atau dalam fail repo

python scripts/n8n_apply.py                      # pratonton: tiada apa-apa ditulis
python scripts/n8n_apply.py --apply \
       --folder-id poXAWVawHdQqPtK3              # import sebenar
```

Placeholder (12 token) diselesaikan **dalam memori** — fail JSON dalam `n8n/workflows/`
tidak diubah, jadi repo kekal bersih tanpa ID khusus instance. `n8n/ids.json` dan
`n8n/apply-report.json` dijana sebagai rekod dan sudah di-`.gitignore`.

Selepas larian, `n8n/apply-report.json` memuatkan bukti bagi setiap sumber: HTTP status,
ID yang dipulangkan pelayan, bilangan nod dibaca semula, dan `active` (mesti `false`).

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

## 2a. Keadaan selepas import

| Perkara | Status |
|---|---|
| 17 Data Table | ✅ dicipta |
| 16 workflow | ✅ diimport, **active = false** |
| ID sebenar | dalam `n8n/ids.json` (tidak di-commit) |
| Placeholder | ✅ tiada baki |
| Credential | ❌ **tiada ikatan** — lihat di bawah |

### Mengapa credential kosong

API `/api/v1/credentials` pulangkan **403** dengan kunci ini, jadi skrip tidak dapat
membaca senarai credential anda. Semasa import, n8n mengikat **semua 20 nod** kepada
satu credential sedia ada bernama `Header Auth account` — iaitu kredensial **workshop**,
bukan Bloomify. Ikatan itu telah **dibuangkan** supaya tiada kredensial lain tersalah guna.

Anda perlu pilih credential pada setiap nod (n8n menandanya merah).

## 2b. Senarai jadual terperinci

Lihat **`n8n/DATA-TABLES.md`** — susunan cipta, 100 lajur dengan jenis, pemetaan
placeholder, workflow yang menggunakan setiap jadual, dan 11 jadual yang belum ada
penulis.

### Credential sudah terikat dalam JSON

Selepas pembetulan, setiap nod yang perlu sudah merujuk credential **mengikut nama**:

| Nama credential | Jenis | Nod |
|---|---|---|
| `Bloomify Webhook Secret` | HTTP Header Auth | 15 webhook |
| `Supabase — Bloomify AI` | HTTP Header Auth (`apikey`) | WF01 |
| `Gemini — Bloomify AI` | HTTP Header Auth (`x-goog-api-key`) | WF04, WF05, WF12 |
| `DeepSeek — Bloomify AI` | HTTP Header Auth (`Authorization`) | WF04 |

n8n memadankan credential mengikut **ID**, bukan nama. Selepas import, buka setiap nod
dan pilih credential yang sepadan — nod akan bertanda merah sehingga anda berbuat
demikian. Ini dijangka.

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

### Cara disyorkan — skrip

Jangan ganti secara manual; 7 token merentas 13 fail mudah tersilap.

```bash
# 1. Semak apa yang belum diisi
python n8n/tools/set-ids.py --check

# 2. Cipta n8n/ids.json (TIDAK di-commit — sudah dalam .gitignore)
cat > n8n/ids.json <<'JSON'
{
  "BLOOMIFY_WF01_ID": "<id workflow WF01>",
  "BLOOMIFY_TABLE_FLOWERS": "<id jadual>",
  "BLOOMIFY_TABLE_ORDERS": "<id jadual>",
  "BLOOMIFY_TABLE_QUOTATIONS": "<id jadual>",
  "BLOOMIFY_TABLE_PAYMENTS": "<id jadual>",
  "BLOOMIFY_TABLE_RECEIPTS": "<id jadual>",
  "BLOOMIFY_TABLE_NOTIFICATIONS": "<id jadual>"
}
JSON

# 3. Pratonton dahulu
python n8n/tools/set-ids.py --map n8n/ids.json --dry-run

# 4. Tulis
python n8n/tools/set-ids.py --map n8n/ids.json

# 5. Sahkan tiada baki
python n8n/tools/set-ids.py --check
```

Langkah 5 mesti mencetak **"Tiada placeholder"** sebelum anda mula import.

> `BLOOMIFY_WF01_ID` hanya boleh diisi **selepas** WF01 diimport. Import WF01 dahulu,
> salin ID-nya, kemudian jalankan skrip, kemudian import selebihnya.

**Alternatif manual:** VS Code → `Ctrl+Shift+H` → cari & ganti merentas `n8n/workflows`.
Risiko: terlepas fail, atau ganti separa (contoh `BLOOMIFY_TABLE_ORDERS` terpotong).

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
