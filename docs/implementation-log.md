# Bloomify AI — Implementation Log

Log ini merekod setiap perubahan yang disahkan, hasil ujian sebenar dan keputusan yang menunggu kelulusan.
Tiada penyataan "berjaya" tanpa bukti. Tiada secret direkod di sini.

---

## Entri 001 — Read-only Environment Audit

- **Tarikh:** 1 Disember 2026, 08:52–08:56 MYT
- **Fasa:** 1 (read-only audit)
- **Mod:** Read-only — tiada resource dicipta/diubah/dipadam
- **Rujukan:** `references/development-roadmap.md` langkah 1

### Development Readiness Report (ringkasan)

| # | Komponen | Status | Bukti |
|---|---|---|---|
| 1 | Hermes Agent runtime | **READY** | v0.23.4 (2026.9.24) stable, install method git |
| 2 | Skill `bloomify-ai` | **READY** | SKILL.md + 8 fail rujukan dipasang |
| 3 | n8n MCP connection | **PARTIALLY READY** | OAuth sah; HTTP 429 rate limit berulang |
| 4 | n8n instance | **READY** | `GET /healthz` → HTTP 200 |
| 5 | n8n version | **UNVERIFIED** | Tidak dipaparkan pada endpoint awam |
| 6 | n8n project & folder | **READY** | 1 personal project |
| 7 | n8n Data Tables | **READY** | Module `data-table` aktif; 2 table wujud |
| 8 | Workflow sedia ada | **READY** | 10 workflow workshop, semua `active: false` |
| 9 | Credentials | **PARTIALLY READY** | Hanya 1 — `DeepSeek account 12` |
| 10 | DeepSeek API | **READY** | Credential wujud + execution berjaya |
| 11 | Gemini (image gen/edit) | **NOT READY** | Tiada credential / env var |
| 12 | Vision model (receipt) | **NOT READY** | Tiada credential |
| 13 | Supabase (Auth/Storage) | **NOT READY** | Tiada credential / CLI / env |
| 14 | GitHub | **NOT READY** | `gh` CLI tiada, tiada repo, tiada token |
| 15 | Netlify | **NOT READY** | CLI tiada, tiada token |
| 16 | WhatsApp Cloud API | **NOT READY** | Tiada token / env |
| 17 | Local project folder | **NOT READY** | Tiada folder projek (hanya sumber skill) |
| 18 | Webhook accessibility | **PARTIALLY READY** | URL awam berfungsi, tiada auth |

### Penemuan persekitaran

- **n8n instance:** `https://n8n.demoappchat.com`
- **Project:** personal, ID `3sIKk0pglILvnkXs` (`dhia shamil <dhiahusna000@gmail.com>`)
- **Team projects:** tidak diaktifkan (`teamProjectsEnabled: false`)
- **Folder sedia ada:** 1 — `Bahagian II - Hermes Agentic Development` (`dU9RCaKDKng4kM36`)
- **Workflow sedia ada:** 10, semua `active: false`
- **Data Table sedia ada:** 2 — `Hermes_Customers_UMK_P01`, `Customers Database`
- **Credential sedia ada:** 1 — `DeepSeek account 12` (`deepSeekApi`)
- **Tag sedia ada:** 0
- **Expression engine:** `legacy`
- **Modules aktif:** 28, termasuk `data-table`, `mcp`, `oauth-server`, `workflow-builder`

### Corak node dalam workflow workshop

`set` (9), `dataTable` (6), `formTrigger` (5), `chainLlm` (4), `lmChatDeepSeek` (4), `manualTrigger` (4),
`outputParserStructured` (3), `if` (1), `respondToWebhook` (1), `webhook` (1).

**Penting:** tiada `httpRequest` dan tiada `code` node digunakan — corak integrasi API luar belum ada preseden pada instans ini.

### Batasan teknikal dikenal pasti

1. **MCP HTTP 429** — 214 retry 429 direkod dalam satu sesi; endpoint memarkir dan mencuba semula sendiri.
2. **Expression engine `legacy`** — expression mesti diuji pada engine ini, bukan dokumentasi engine baru.
3. **Data Tables** — atomicity untuk concurrent slot booking belum dibuktikan (risiko TC17).
4. **Webhook lalai tidak selamat** — workflow `04` guna `authentication: none` + `allowedOrigins: "*"`. Corak ini DILARANG untuk Bloomify.
5. **Tiada team project** — pengasingan hanya melalui folder.

### Kesimpulan audit

Infrastruktur n8n teras sedia; majoriti dependency luar masih belum wujud.
Boleh mula Fasa 2 sebahagiannya; Fasa 3–5 tersekat sehingga Gemini & Supabase disediakan.

---

## Entri 002 — Project Initialisation

- **Tarikh:** 1 Disember 2026, 09:12–09:20 MYT
- **Fasa:** 1.5 (initialisation sahaja)
- **Mod:** Penciptaan resource asas — tiada workflow, Data Table, kod atau deploy
- **Kelulusan:** Diberikan oleh pengguna untuk initialisation sahaja

### Semakan kestabilan MCP sebelum mula

- Log menunjukkan `n8n-official: revived — session healthy again after parking (parked → connected)` pada 09:11:29.
- Satu probe read-only (`search_folders`, query "Bloomify") → berjaya, `count: 0`.
- **Operasi tulis n8n (create_folder) berjaya** pada 09:13 dan disahkan melalui read-back pada 09:13.
- **Sambungan gagal semula pada 09:14:27** semasa verifikasi akhir: 3 read call (`search_workflows`,
  `search_data_tables`, `list_workflow_tags`) pulang `MCPError: Server returned an error response`,
  diikuti `keepalive failed (connected → degraded)` pada 09:14:29.
- Kiraan `HTTP 429` dalam log meningkat daripada 214 kepada **438** sepanjang tempoh ini — konsisten
  dengan rate limiting berulang pada endpoint `/mcp-server/http`.
- **Tiada retry** dilakukan selepas kegagalan itu, mengikut arahan pengguna. Verifikasi akhir melalui MCP
  **tidak dapat diselesaikan**.

### Resource n8n dicipta

| Resource | Jenis | ID | Lokasi |
|---|---|---|---|
| `Bloomify AI` | Folder | `poXAWVawHdQqPtK3` | Top-level dalam personal project `3sIKk0pglILvnkXs` |

- `parentFolderId: null` → disahkan top-level, bukan nested di bawah `Bahagian II`.
- Disahkan melalui `search_folders` selepas penciptaan: `path: ["Bloomify AI"]`.
- Jumlah folder selepas operasi: **2** (tiada duplikasi).

### Tag

- **TIDAK DICIPTA.** MCP n8n (`n8n-official`) hanya menyediakan `list_workflow_tags` — tiada tool `create_tag`.
- Tag dalam n8n biasanya tercipta secara implisit apabila workflow ditugaskan tag tersebut, tetapi penciptaan workflow adalah dilarang pada fasa ini.
- **Tindakan:** tangguh sehingga workflow pertama (`WF01`) dicipta.

### Resource tempatan dicipta

- **Path:** `C:\Users\My Pc\Documents\bloomify-ai`
- **Status sebelum:** tidak wujud (disahkan).
- **Struktur:** mengikut `references/frontend-design.md`.

Fail yang dicipta: `.gitignore`, `.env.example`, `README.md`, `docs/implementation-log.md`, dan `.gitkeep` dalam setiap direktori kosong.

**Tiada fail kod dicipta.** Tiada mock authentication. Tiada `config.js`, `api.js`, `auth.js` atau HTML.

### Git

Direkod dalam entri 003 di bawah.

### Ujian dijalankan

| ID | Ujian | Hasil |
|---|---|---|
| INIT-01 | Folder `Bloomify AI` tidak wujud sebelum operasi | PASS — `count: 0` |
| INIT-02 | Folder dicipta di top-level dalam personal project | PASS — `parentFolderId: null` |
| INIT-03 | Tiada folder duplikat selepas penciptaan | PASS — 2 folder sahaja, nama unik |
| INIT-04 | Folder `Bahagian II` tidak berubah | PASS — masih `dU9RCaKDKng4kM36`, nama & path sama |
| INIT-05 | Tiada workflow dicipta / diaktifkan | **SEBAHAGIAN** — snapshot 08:55: 10 workflow, semua `active: false`. Hanya 1 operasi tulis (create_folder) dijalankan. Verifikasi akhir gagal (MCP error). |
| INIT-06 | Tiada Data Table dicipta | **SEBAHAGIAN** — snapshot 08:55: 2 table. Tiada operasi tulis Data Table dijalankan. Verifikasi akhir gagal (MCP error). |
| INIT-07 | `.gitignore` melindungi `.env` dan fail credential | PASS — disahkan melalui `git check-ignore` |
| INIT-08 | Tiada secret dalam fail yang dicipta | PASS — tiada nilai, hanya nama kunci dalam `.env.example` |

### Ralat / batasan semasa initialisation

1. **Tag `bloomify-ai` tidak dapat dicipta** — had keupayaan MCP (tiada tool `create_tag`).
2. **MCP 429 masih berisiko** — sambungan stabil sepanjang operasi ini, tetapi isu akar (10 proses Hermes serentak) belum diselesaikan.
3. **Tiada `gh` / `netlify` CLI** — repo Git adalah tempatan sahaja, tiada remote.

---

## Entri 003 — Git repository initialisation

- **Tarikh:** 1 Disember 2026
- **Repo:** tempatan sahaja, tiada remote, tiada push
- **Branch awal:** `main`
- **Commit awal:** `1718582` — 13 fail, 347 baris
- **Identity Git:** diambil daripada Git global sedia ada (tiada config global diubah)

### Hasil ujian `.gitignore`

13 laluan sensitif disahkan **diabaikan**: `.env`, `.env.local`, `credentials.json`, `service-account-prod.json`,
`auth.json`, `secrets.json`, `receipts/`, `payment-receipts/`, `data/customer/`, `node_modules/`, `logs/`,
`id_rsa`, `.supabase/`.

5 laluan sah disahkan **boleh di-commit**: `.env.example`, `README.md`, `docs/implementation-log.md`,
`js/config.js`, `css/global.css`.

`git ls-files` disahkan **tiada** `.env`, credential, `.pem` atau private key di-track.

### Fail di-track (13)

`.env.example`, `.gitignore`, `README.md`, `docs/implementation-log.md`, dan 9 fail `.gitkeep`
(customer, seller, css, js, assets/images, assets/icons, assets/logo, n8n/workflows, n8n/data-tables).

---

## Entri 004 — Kelulusan initialisation & keputusan skop seterusnya

- **Tarikh:** 1 Disember 2026
- **Mod:** Tiada perubahan kepada resource. Hanya rekod keputusan.

### Kelulusan

Project Initialisation Report **diluluskan** oleh pengguna.

### Keputusan yang direkod (mengikat untuk fasa seterusnya)

1. **Tiada mock authentication.** `WF01` hanya akan dibina selepas **Supabase Authentication sebenar** dikonfigurasikan.
2. **Milestone seterusnya:** konfigurasi **Google Gemini API** dan **Supabase** — dilakukan oleh pengguna sendiri, di luar Hermes.
3. **Tiada workflow atau Data Table** dicipta sehingga itu selesai.
4. Resource sedia ada dikekalkan: folder n8n `Bloomify AI` (`poXAWVawHdQqPtK3`), folder tempatan
   `C:\Users\My Pc\Documents\bloomify-ai`, repo Git dan log ini.
5. Resource workshop **tidak** disentuh.
6. Tiada retry agresif MCP. Jika 429 berulang semasa kerja akan datang: berhenti dan lapor.

### Keadaan semasa

Hermes berada dalam mod sedia (standby). Tiada kerja pembangunan dijalankan.

---

## Keputusan yang menunggu kelulusan

| # | Perkara | Status |
|---|---|---|
| 1 | Cipta workflow `WF01 Authentication Validation` | Menunggu kelulusan pengguna |
| 2 | Cipta Data Tables Bloomify | Menunggu kelulusan pengguna |
| 3 | Pilih model vision untuk receipt extraction | Menunggu keputusan pengguna |
| 4 | Selesaikan isu MCP 429 | Menunggu tindakan admin/pengguna |
| 5 | Sediakan Gemini & Supabase credential | Menunggu pengguna |

---

## Keperluan luar yang belum tersedia

| Keperluan | Status | Kesannya kepada MVP |
|---|---|---|
| Gemini API credential | Tiada | Tiada AI bouquet generation / refinement |
| Supabase project + credential | Tiada | Tiada login, guest session, private storage |
| Vision model | Belum dipilih | Tiada AI receipt extraction |
| WhatsApp Cloud API | Tiada | Tiada notifikasi WhatsApp |
| GitHub remote + `gh` CLI | Tiada | Tiada backup/kolaborasi remote |
| Netlify + CLI | Tiada | Tiada deployment frontend |
