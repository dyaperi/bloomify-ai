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

## Entri 005 — Kemas kini keperluan: toolchain & hosting (Vercel)

- **Tarikh:** 1 Disember 2026
- **Mod:** Kemas kini dokumentasi & restruktur folder tempatan. Tiada resource n8n disentuh.
- **Kelulusan:** Diberikan oleh pengguna (arahan kemas kini keperluan).

### Keputusan yang direkod

| Perkara | Sebelum | Selepas |
|---|---|---|
| Frontend hosting | Netlify | **Vercel** |
| Penempatan fail deployable | root repo | **`frontend/`** (Vercel Root Directory) |
| Repository | GitHub private | GitHub private — **satu repo untuk semua** |
| Toolchain | tidak dinyatakan | Hermes + VS Code + Live Server + Git |

**Toolchain penuh yang diluluskan:** Hermes (development agent), Visual Studio Code (editor), VS Code Live
Server (local testing), Git (version control), GitHub private (satu repository), Vercel (frontend hosting),
existing n8n instance (backend), Supabase (authentication & storage).

### Satu repository untuk semua

Repository menyimpan: source code frontend, export JSON workflow n8n (selepas disanitasi), skema Data
Table, dan dokumentasi. Tiada repo kedua.

### Sempadan deploy

`frontend/` ialah Vercel Root Directory — satu-satunya laluan yang di-deploy. `docs/`, `n8n/workflows/`
dan `n8n/data-tables/` kekal di luar dan tidak boleh dicapai secara awam.

### Fail skill dikemas kini

| Fail | Perubahan |
|---|---|
| `SKILL.md` | Bahagian baharu **Confirmed toolchain and hosting**; gate map `GitHub + Netlify` → `GitHub + Vercel` |
| `references/technical-architecture.md` | Netlify → Vercel; jadual toolchain; **repository layout**; **deploy boundary rule**; **sanitisation rule** |
| `references/frontend-design.md` | Struktur folder ditulis semula dengan `frontend/`; boundary rule; local testing Live Server |
| `references/development-roadmap.md` | Langkah 1 & 8: Vercel, satu repo, semakan akses awam |
| `references/solution-blueprint.md` | Bahagian **Confirmed delivery stack** ditambah (tanpa ubah skop produk) |

### Restruktur folder tempatan

```
sebelum:  css/ js/ customer/ seller/ assets/        (di root repo)
selepas:  frontend/css/ js/ customer/ seller/ assets/
```

Dijalankan dengan `git mv` supaya sejarah Git dikekalkan. `docs/`, `n8n/`, `README.md`, `.gitignore`
dan `.env.example` kekal di root.

### Fail dikemas kini di peringkat projek

| Fail | Perubahan |
|---|---|
| `README.md` | Jadual toolchain; struktur `frontend/`; sempadan deploy; peraturan sanitasi export |
| `.gitignore` | `.netlify/` → `.vercel/`, tambah `.vercelignore` |
| `.env.example` | `NETLIFY_*` dibuang; `VERCEL_AUTH_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `GITHUB_REPO_URL` ditambah (nama sahaja, nilai kosong) |

### Dikekalkan tanpa perubahan

- Semua keperluan bisnes dan fitur MVP dalam `solution-blueprint.md` — **tiada skop dibuang**
- Folder n8n `Bloomify AI` (`poXAWVawHdQqPtK3`)
- 10 workflow workshop dan folder `Bahagian II` (`dU9RCaKDKng4kM36`)
- 2 Data Table workshop dan credential DeepSeek
- Keputusan: tiada mock authentication; `WF01` selepas Supabase Auth sebenar

### Ujian

| ID | Ujian | Hasil |
|---|---|---|
| CFG-01 | Netlify bukan lagi keperluan aktif | PASS — baki sebutan hanya rekod sejarah (Entri 001–002) dan nota "menggantikan Netlify" |
| CFG-02 | Semua fail deployable dalam `frontend/` | PASS — 5 direktori dipindah, root repo bersih |
| CFG-03 | `docs/`, `n8n/` kekal di luar `frontend/` | PASS |
| CFG-04 | Sejarah Git fail dipindah dikekalkan | PASS — 7 `R` (rename) dalam `git status`, guna `git mv` |
| CFG-05 | Tiada secret dalam fail dikemas kini | PASS — `.env.example` nilai kosong |
| CFG-06 | Skop MVP tidak berubah | PASS — blueprint hanya ditambah bahagian stack |
| CFG-07 | Skill `bloomify-ai` tidak memerlukan Netlify lagi | PASS — 0 rujukan Netlify sebagai keperluan |

---

## Entri 006 — Development Readiness Verification (selepas setup Gemini/Supabase/GitHub)

- **Tarikh:** 1 Disember 2026, 09:49–10:00 MYT
- **Mod:** Verifikasi read-only. Tiada workflow, Data Table atau deploy. Tiada push.
- **Rujukan:** pelan penuh di `docs/wf01-authentication-plan.md`

### Keputusan status

| # | Komponen | Status | Bukti |
|---|---|---|---|
| 1 | Local Git repo | **READY** | branch `main`, working tree bersih, 4 commit |
| 2 | GitHub remote | **READY** | `git ls-remote --heads origin` → `a0363d5…refs/heads/main`, sama dengan HEAD |
| 3 | Sync dengan origin | **READY** | `rev-list --left-right --count origin/main...main` → `0  0` |
| 4 | Struktur `frontend/` | **READY (kosong)** | 9 direktori wujud; hanya `.gitkeep`; tiada `index.html`, tiada kod |
| 5 | n8n MCP connection | **NOT READY** | Diparkir 09:24:20; tools tidak ter-mount; 466 kiraan HTTP 429 |
| 6 | n8n folder `Bloomify AI` | **UNVERIFIED** | Tidak dapat disoal — MCP down |
| 7 | Credential Gemini dalam n8n | **UNVERIFIED** | Tidak dapat disenaraikan — MCP down |
| 8 | Kunci Gemini pada mesin ini | **NOT READY** | Tiada `.env`; tiada env var `GEMINI_*` |
| 9 | Keupayaan Gemini image gen + edit | **VERIFIED (dokumentasi)** | Model `gemini-2.5-flash-image` sokong kedua-dua; belum diuji pada akaun |
| 10 | Credential/config Supabase | **NOT READY** | Tiada `.env`, tiada env var, tiada `supabase` CLI |
| 11 | Keperluan Supabase Auth | **READY (direka)** | Kontrak token disahkan melalui `GET /auth/v1/user` |

### Penemuan Gemini (dokumentasi rasmi)

- Model: **`gemini-2.5-flash-image`** (Nano Banana) — input Text+Image, output Text+Image.
- **Satu model, satu endpoint** untuk generate dan edit:
  `POST https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-image:generateContent`
  dengan header `x-goog-api-key`.
- Image editing dicapai dengan menghantar **bytes imej asal** dalam `contents` bersama prompt teks —
  ini memenuhi keperluan "refine imej yang sama", bukan menjana imej baharu.
- Model Imagen lama (`generate_images`) dikategorikan legacy; jangan guna untuk MVP.
- **Belum diuji pada akaun sebenar.** Tiada panggilan billable dibuat (kekangan pengguna).

### Penemuan Supabase (dokumentasi rasmi)

- JWKS: `GET https://<project>.supabase.co/auth/v1/.well-known/jwks.json` — **kosong** jika projek guna
  shared secret HS256. Asymmetric (ES256/RS256) ialah default yang disyorkan Supabase.
- **Keputusan reka bentuk:** sahkan token melalui `GET /auth/v1/user` (apikey publishable + bearer).
  HTTP 200 = sah. Berfungsi untuk HS256 dan ES256 tanpa library kriptografi dalam n8n.
- Jangan percaya `user_metadata` (boleh diubah client). Peranan diambil dari `app_metadata.role`.

### Konfigurasi yang masih hilang

`SUPABASE_URL`, Supabase publishable key, credential Supabase dalam n8n, test user, Google OAuth provider,
MFA untuk seller, kunci Gemini pada mesin tempatan, Vercel/`gh` CLI.

### Kemas kini log

- Tambah `docs/wf01-authentication-plan.md` — pelan + 12 acceptance criteria.
- Entri ini menggantikan jadual "Keperluan luar" di atas untuk item GitHub (kini READY).

---

## Entri 007 — Landing Page (frontend awal)

- **Tarikh:** 1 Disember 2026
- **Mod:** Implementasi frontend sahaja. Tiada workflow, Data Table, API atau deploy.
- **Sebab:** n8n MCP tidak stabil (HTTP 429) — kerja beralih ke frontend mengikut arahan pengguna.

### Fail dicipta

| Fail | Saiz | Peranan |
|---|---|---|
| `frontend/index.html` | 18.3 KB | Landing page (entri Vercel) |
| `frontend/css/global.css` | 9.6 KB | Design token, reset, tipografi, butang |
| `frontend/css/customer.css` | 19.0 KB | Gaya seksyen landing |
| `frontend/css/responsive.css` | 6.7 KB | Media queries + print |
| `frontend/js/sample-data.js` | 4.3 KB | **Data contoh** 6 bouquet (dilabel jelas) |
| `frontend/js/landing.js` | 14.2 KB | Render kad, nav, reveal, toast |
| `frontend/assets/images/hero-bouquet.svg` | 17.9 KB | Ilustrasi bouquet (grafik SVG) |
| `frontend/assets/logo/bloom-mark.svg` | 0.7 KB | Logo mark |

**Jumlah:** 8 fail baharu, 116 KB. Direktori `customer/` dan `seller/` kekal kosong (halaman belum dibina).

### Seksyen

Navigation · Hero · Ribbon majlis · Katalog (6 kad, horizontal snap) · AI Bouquet Studio (panel plum) ·
Cara ia berfungsi (4 langkah) · CTA · Footer.

### Kepatuhan reka bentuk

- Palet diluluskan sahaja: lavender `#CDB4DB`, sage `#B8D8BA`, soft pink `#F5CDD5`, cream `#FFF8ED`, deep plum `#40384C`.
- Tipografi: Cormorant Garamond (display) + Inter (body), dengan fallback Georgia/system-ui jika fon gagal dimuat.
- Tiada fail AI atau pembayaran disimulasi. Butang ke halaman belum siap memaparkan toast status yang jujur.
- Semua harga dilabel "Anggaran contoh"; setiap kad mempunyai badge "Data contoh".

### Ujian dijalankan (pelayar sebenar, Chromium)

| ID | Ujian | Hasil |
|---|---|---|
| FE-01 | Semua aset dimuat (HTTP 200) | PASS — 8/8 |
| FE-02 | Ralat konsol | PASS — 0 ralat |
| FE-03 | Kad katalog dijana | PASS — 6 kad, 18 swatch |
| FE-04 | Imej dimuat dengan alt | PASS — 3/3, semua ada `alt` |
| FE-05 | Hierarki heading | PASS — h1 → h2 → h3, tiada lonjakan |
| FE-06 | Desktop 1440×900 | PASS — tiada overflow mendatar |
| FE-07 | Mudah alih 390×844 | PASS — `scrollWidth` = `innerWidth` |
| FE-08 | Nav mudah alih | PASS — `aria-expanded` bertukar, panel legap penuh |
| FE-09 | Butang scroll katalog | PASS — 0 → 302 px; `prev` disabled pada awal |
| FE-10 | Penjajaran kad dengan container | PASS — 16 px = 16 px (dibaiki daripada 0 px) |
| FE-11 | Toast status | PASS — muncul dengan teks yang jelas |
| FE-12 | `lang="ms"`, skip link | PASS |

### Pepijat ditemui & dibaiki semasa ujian

1. **`scroll-snap` menggeser trek 16 px** → kad pertama terpotong. Dibaiki guna `scroll-padding-inline` + `scroll-margin-inline-start`.
2. **Panel nav mudah alih tidak legap / tidak full-bleed** → dibaiki guna `calc(-50vw + 50%)` + latar legap.
3. **Bar pengumuman terlipat dua baris** pada mudah alih → segmen ketiga disembunyikan ≤640 px.
4. **Ilustrasi awal kelihatan seperti cincin rata** → enjin bunga ditulis semula tiga kali (elips → kelopak tirus → kelopak lebar berlapis) + pembalut kertas.
5. **Bunga pucat pada palet cerah** → tambah medan `artBase` per item untuk kontras.

### Belum dibuat

- Halaman `customer/` lain (login, katalog penuh, studio, checkout) — belum ada.
- `frontend/js/config.js`, `api.js`, `auth.js` — sengaja tidak dicipta (tiada mock auth).
- `frontend/index.html` belum disambung ke mana-mana API.
- Deploy Vercel — belum.

---


## Entri 008 — Fasa 1.1: Refinement UI/UX Landing Page

- **Tarikh:** 1 Disember 2026
- **Mod:** Frontend sahaja. Tiada workflow, Data Table, API, deploy atau push.
- **Sebab:** hasil semakan pengguna melalui Live Server.

### Ringkasan perubahan

| # | Perkara | Sebelum | Selepas |
|---|---|---|---|
| 1 | Imej hero | Ilustrasi SVG abstrak | Foto bouquet sebenar (imej konsep) |
| 2 | Kad katalog | Ilustrasi SVG dijana JS | 7 foto Pexels, krop seragam |
| 3 | Studio AI | Teks + 3 kotak langkah | Panel UI boleh dilihat (tidak berfungsi) |
| 4 | Proses | Nombor sahaja | Ikon SVG + label "Langkah 0N" |
| 5 | Jarak seksyen | 4.5–8.5 rem | 3–6 rem |
| 6 | Logo | 34 px | 44 px (36 px mudah alih) |
| 7 | Lokasi "Kuala Lumpur" | Disebut di 3 tempat | **Dibuang** — belum disahkan |
| 8 | Rujukan WF02 / Data Table | Terlihat di nota katalog | **Dibuang** dari teks awam |

### Imej

- 7 foto daripada **Pexels** (Pexels License) — percuma untuk komersial, tiada atribusi wajib.
- Disimpan sebagai `frontend/assets/images/*.jpg`, dikrop dengan Pillow:
  hero 900×1058 (4:4.7), kad 720×778 (5:5.4), kualiti 82–84.
- Kredit penuh: `docs/image-credits.md` (di luar sempadan deploy).
- Fail SVG lama `hero-bouquet.svg` dibuang (tidak digunakan).
- Setiap kad dan hero dilabel **"Imej konsep"** / **"Data contoh"** supaya tidak
  disalah anggap sebagai kerja florist sebenar.

### Fail diubah

| Fail | Perubahan |
|---|---|
| `frontend/index.html` | Hero foto, sorotan Studio AI, panel demo, ikon langkah, footer baharu |
| `frontend/js/sample-data.js` | Medan `image` + `alt`, deskripsi sepadan foto, harga diselaraskan |
| `frontend/js/landing.js` | Penjana SVG dibuang (~200 baris → 8 KB); render `<img>` |
| `frontend/css/global.css` | Jarak, kontras teks, wash lavender/sage lebih kuat |
| `frontend/css/customer.css` | Foto kad, panel demo, ikon, footer, tag legap |
| `frontend/css/responsive.css` | Blok refinement untuk 900 / 640 / 380 px |
| `docs/image-credits.md` | **Baharu** — kredit & lesen imej |
| `frontend/assets/images/*.jpg` | **Baharu** — 7 foto |

### Ujian (Chromium, pelayar sebenar)

| ID | Ujian | Hasil |
|---|---|---|
| R-01 | Ralat konsol | PASS — 0 ralat |
| R-02 | Desktop 1440×900 | PASS — `scrollWidth` 1425 ≤ 1440 |
| R-03 | Mudah alih 390×844 | PASS — `scrollWidth` = `innerWidth` = 390 |
| R-04 | Semua imej dimuat | PASS — 7/7 (lazy-load disahkan selepas tatal trek) |
| R-05 | Semua imej ada `alt` | PASS |
| R-06 | Tiada "Kuala Lumpur" | PASS — imbasan teks kosong |
| R-07 | Tiada "WF02" / "Data Table" / "Netlify" | PASS |
| R-08 | Pautan kosong (`href="#"`) | PASS — 0 |
| R-09 | Penjajaran harga kad | PASS — `.card__foot` `margin-top:auto` + clamp 3 baris |
| R-10 | Panel demo studio dilabel | PASS — "Pratonton · tidak berfungsi" |
| R-11 | Nav mudah alih & toast | PASS — diuji terdahulu, tidak regress |

### Pepijat ditemui semasa refinement

1. **Foto hero menyatu dengan latar** — krop terlalu longgar; dikrop semula 72% → dan ditambah garis bingkai + vignette pada `arch`.
2. **Nombor indeks kad tidak kelihatan** pada foto → ditukar kepada pil gelap legap.
3. **Harga tidak sejajar** antara kad → `.card__body { flex:1 }` + `.card__foot { margin-top:auto }` + `line-clamp:3`.
4. **Tangan kelihatan dalam kad 03** → krop semula (fokus 0.28, tetingkap 60%).
5. **Swatch plum hilang pada panel gelap** → cincin luar 1.5 px.
6. **Label "Anggaran contoh" terlipat dua baris** → `white-space: nowrap`, letter-spacing dikurangkan.
7. **Tag "Data contoh" separa telus** → latar legap 94%.

### Belum dibuat / batasan

- Halaman `customer/` lain (login, katalog penuh, studio berfungsi) belum ada.
- Panel studio ialah **lukisan statik** — tiada slider, tiada pemilihan sebenar.
- Tiada sambungan API; tiada pengesahan Supabase; tiada workflow n8n.
- Foto ialah stok, bukan produk florist — perlu diganti sebelum produksi.
- Deploy Vercel & push GitHub: belum (menunggu kelulusan).

---


## Entri 009 — Fasa Batch: Frontend Pelanggan Lengkap (13 halaman)

- **Tarikh:** 1 Disember 2026
- **Mod:** Implementasi frontend sahaja. Tiada workflow n8n, Data Table, Supabase, deploy atau push.
- **Asas reka bentuk:** Landing Page V2 diterima sebagai baseline (arahan pemilik projek).

### Halaman siap (13 + landing)

| # | Fail | Kandungan |
|---|---|---|
| 1 | `customer/katalog.html` | Katalog penuh — carian, penapis majlis, susunan, empty state |
| 2 | `customer/bouquet.html` | Butiran bouquet (`?id=`) + not-found state |
| 3 | `customer/login.html` | Log masuk Supabase (format sahaja) |
| 4 | `customer/register.html` | Daftar akaun + consent WhatsApp |
| 5 | `customer/studio.html` | Studio 6 seksyen + anggaran + pratonton |
| 6 | `customer/reka-saya.html` | Reka tersimpan (empty state + contoh) |
| 7 | `customer/checkout.html` | Permintaan pesanan + slot + ringkasan |
| 8 | `customer/sebut-harga.html` | Sebut harga v1 + perbandingan anggaran |
| 9 | `customer/bayaran.html` | Arahan bayaran + muat naik resit |
| 10 | `customer/jejak.html` | Penjejakan + timeline 8 langkah |
| 11 | `customer/sejarah.html` | Sejarah pesanan (empty + contoh) |
| 12 | `customer/profil.html` | Profil + notifikasi + danger zone |
| 13 | `customer/notifikasi.html` | Senarai notifikasi + tab penapis |

Landing (`index.html`) dikemas kini: nav ke halaman sebenar, CTA "Mula Reka" ke
`/customer/studio.html`, kad katalog boleh diklik ke butiran.

### Modul kongsi baharu

| Fail | Peranan |
|---|---|
| `js/config.js` | Konfigurasi awam sahaja; semua nilai kosong (tiada secret) |
| `js/api.js` | 16 kontrak endpoint + `BloomifyAPI.call()` yang **menolak** jika backend tiada |
| `js/ui.js` | Nav, header, reveal, toast, `formatRM`, pengesahan borang, `setBusy` |
| `js/cards.js` | Render kad bouquet kongsi |
| `js/page-*.js` | 11 skrip halaman |

### Keadaan UI yang dilaksanakan

loading (spinner/skeleton), empty (6 tempat), error (borang + ralat fail), disabled
(refine, padam akaun, continue), success — success **hanya** untuk tindakan sebenar
(pengesahan format). Tiada success palsu untuk pesanan, bayaran atau AI.

### Peraturan bisnes yang dipelihara

- Aliran: Reka → Permintaan → Semakan florist → Sebut harga → Penerimaan → Bayaran →
  **Pengesahan manual** → Penyediaan → Pickup/Penghantaran → Selesai.
- Anggaran harga dikira deterministik daripada harga bahan (sen), **bukan** oleh AI.
- Muat naik resit **tidak** mengesahkan bayaran.
- Tiada QR DuitNow atau nombor akaun rekaan.
- Tiada mock login, tiada token hardcoded, tiada `localStorage`/`sessionStorage`.

### Ujian dijalankan (Chromium, pelayar sebenar)

| ID | Ujian | Hasil |
|---|---|---|
| B-01 | 16 URL dimuat | PASS — 0 ralat konsol, 0 respons 404 |
| B-02 | Kandungan dinamik | PASS — kad, butiran, opsyen studio, ringkasan checkout |
| B-03 | Overflow 390 / 768 / 1440 | PASS — 14 halaman × 3 lebar, tiada overflow |
| B-04 | Pautan dalaman (14) | PASS — semua HTTP 200 |
| B-05 | Aset `src` | PASS — semua 200 |
| B-06 | Pengesahan borang checkout | PASS — 6 medan ditanda, fokus ke medan pertama |
| B-07 | Pengesahan log masuk | PASS — e-mel & panjang kata laluan |
| B-08 | Tiada sesi / storan | PASS — `getSession()` null, localStorage 0, sessionStorage 0 |
| B-09 | Jana imej = tiada imej palsu | PASS — tiada `<img>` dijana, mesej jujur |
| B-10 | Muat naik resit: had saiz | PASS — 6 MB ditolak |
| B-11 | Muat naik resit: jenis | PASS — `.txt` ditolak |
| B-12 | Butang continue studio | PASS — `aria-disabled` sampai komponen lengkap |
| B-13 | Aksesibiliti | PASS — 38 input berlabel, 0 butang ikon tanpa label, skip link pertama |
| B-14 | `lang="ms"`, satu `h1` setiap halaman | PASS |

### Pepijat ditemui & dibaiki

1. **`[hidden]` tidak berkesan** pada `.alert`/`.field` (display:flex/grid menang) →
   `[hidden]{display:none!important}` dalam `global.css`. Ini menyebabkan amaran
   "tiada reka bentuk" muncul walaupun ada, dan medan alamat muncul untuk pickup.
2. **Harga dibundarkan** — RM 4.50 dipaparkan "RM 5" → `formatRM` kini tunjuk
   perpuluhan hanya apabila perlu.
3. **Ralat fail muat naik dipadam sendiri** — `clearFile()` menetapkan
   `fileError.hidden = true` selepas ralat ditetapkan → dipisahkan kepada `fail()`.
4. **Menu mudah alih tiada log masuk** — butang disembunyikan ≤900px → pautan
   "Reka Saya / Log masuk / Daftar" ditambah ke panel menu.
5. **Handler berganda** — landing.js dan ui.js kedua-duanya mengendalikan nav/toast →
   nav toggle membatalkan dirinya. landing.js dipermudah.
6. **"Reben Reben satin"** — label berganda dalam ringkasan checkout.

### Perkara yang masih menunggu backend

| Ciri | Endpoint | Status |
|---|---|---|
| Katalog sebenar | `GET /catalogue` | Data contoh |
| Jana imej | `POST /design/generate` | Tiada panggilan |
| Halus imej | `POST /design/refine` | Butang disabled |
| Simpan reka bentuk | `POST /design/save` | Notis log masuk |
| Hantar pesanan | `POST /orders/create` | Tiada pesanan dicipta |
| Sebut harga | `POST /quotation/respond` | Notis sahaja |
| Muat naik resit | `POST /payment/upload` | Semakan pelayar sahaja |
| Penjejakan | `GET /orders/track` | Timeline contoh |
| Notifikasi | `GET /notifications` | Senarai contoh |
| Profil | `PATCH /profile` | Tiada simpanan |

### Batasan

- Tiada akaun sebenar; semua halaman akaun menggunakan empty state + contoh berlabel.
- Studio tidak menyimpan keadaan antara halaman — data dihantar ke checkout melalui
  query string (bukan storan pelayar).
- Tiada imej AI dijana; pratonton kekal kosong dengan penjelasan.
- `frontend/seller/` masih kosong.

---


## Entri 010 — Fasa A–F: Seller Dashboard, Auth, n8n, Integrasi, Deploy Readiness

- **Tarikh:** 1 Disember 2026
- **Mod:** Implementasi autonomi. **Tiada** workflow n8n dicipta, **tiada** deploy, **tiada** push,
  **tiada** panggilan AI berbayar.

### Fasa A — Seller Dashboard (SIAP, diuji)

| Fail | Peranan |
|---|---|
| `seller/login.html` | Log masuk penjual + medan MFA (format sahaja) |
| `seller/dashboard.html` | Shell: sidebar 12 seksyen + drawer butiran |
| `css/seller.css` | Gaya dashboard (tokens sama) |
| `js/seller-data.js` | Data contoh (8 pesanan, 10 bunga, 5 pelanggan…) |
| `js/seller.js` | Router + 12 renderer + drawer |
| `js/page-seller-login.js` | Pengesahan borang |

Seksyen: Ringkasan · Pesanan · Butiran pesanan · Sebut harga · Bunga · Pilihan bouquet ·
Harga · Pelanggan · Semak bayaran · Penghantaran · Notifikasi · Tetapan.

**Pemisahan AI vs manusia:** panel bayaran menunjukkan "Ekstrak AI (tidak mengesahkan)" dan
"Pengesahan bank (manual)" sebagai dua blok berasingan.

### Fasa B — Supabase Auth & Storage (DITULIS, BELUM DIUJI)

| Fail | Kandungan |
|---|---|
| `js/auth-service.js` | ES module; daftar, log masuk, log keluar, reset, Google, tetamu, MFA, peranan |
| `js/auth-guard.js` | Penjaga halaman `data-require-auth` / `data-require-seller` |
| `docs/supabase-setup.sql` | Profil, trigger, polisi RLS, 3 bucket private + polisi storan |

**BLOCKER:** `supabaseUrl` dan `supabasePublishableKey` belum diterima. Tanpa nilai ini:
- Klien tidak dicipta
- Semua fungsi memulangkan `{ ok:false, reason:"not_configured" }`
- Halaman akaun memaparkan sepanduk "mod pratonton" — **tidak menyekat** (elak penyekatan palsu)

**Belum diuji:** daftar, log masuk, pengesahan e-mel, reset, MFA, Google, RLS, signed URL.

### Fasa C — n8n (DIJANA, BELUM DIIMPORT)

Satu semakan MCP terkawal: tool registry **tidak memuatkan** tool n8n → dihentikan mengikut arahan.

Dijana secara tempatan:
- `n8n/workflows/*.json` — **16 workflow** (WF01, 02, 03, 04, 05, 06, 08, 09, 10, 11, 12, 13, 15, 16, 17, 19)
- `n8n/data-tables/schema.json` — 17 jadual
- `n8n/manifest.json`, `n8n/workflows/README.md`, `docs/n8n-import-guide.md`

**Semua berstatus `UNTESTED`.** Tiada satu pun dijalankan.

Kawalan yang dibina ke dalam definisi: webhook `headerAuth`, WF01 di hadapan setiap route
peribadi, semakan peralihan status pada WF15, WF12 sentiasa `payment_confirmed: false`.

### Fasa D — DeepSeek & Gemini (DITAKRIF, TIADA PANGGILAN)

WF04/WF05/WF12 mengandungi nod HTTP ke DeepSeek dan Gemini dengan nota kos.
**Tiada permintaan dihantar.** Kelulusan diperlukan sebelum sebarang ujian berbayar.

Tidak disahkan: ketersediaan model, kuota, harga sebenar, kualiti output.

### Fasa E — Integrasi (SEBAHAGIAN)

- `js/data-source.js` — memilih API atau data contoh; **tiada kejayaan palsu**
- `customer/katalog.html` memaparkan badge "Data contoh" / "Katalog langsung" mengikut sumber
- Halaman lain masih membaca `sample-data.js` (belum ada endpoint sebenar untuk disambung)
- Query string checkout masih membawa spesifikasi reka bentuk (bukan data peribadi).
  **Hutang teknikal:** perlu diganti dengan `design_id` apabila `/design/save` berfungsi.

### Fasa F — Vercel (SEDIA, BELUM DEPLOY)

- `frontend/vercel.json` — CSP, X-Frame-Options, nosniff, Referrer-Policy, cache aset, noindex `/seller/`
- `frontend/robots.txt`
- `docs/vercel-deploy.md` — senarai semak + Site URL Supabase + CORS

### Ujian dijalankan

| ID | Ujian | Hasil |
|---|---|---|
| F-01 | 18 halaman × 3 lebar (390/768/1440) | PASS — 54 muatan, 0 ralat konsol, 0 × 404, 0 overflow |
| F-02 | 17 pautan dalaman | PASS — semua 200 |
| F-03 | Aset `src` | PASS — semua 200 |
| F-04 | 12 seksyen dashboard | PASS — semua render, 0 ralat |
| F-05 | Drawer butiran pesanan | PASS — buka/tutup, fokus dipulihkan |
| F-06 | Penapis + carian pesanan | PASS — 8 → 1 baris |
| F-07 | Tindakan tulis dashboard | PASS — notis muncul, toggle revert, tiada data berubah |
| F-08 | Auth guard tanpa Supabase | PASS — sepanduk pratonton, tiada redirect, 0 ralat |
| F-09 | JSON workflow (16) | PASS — skema sah, sambungan konsisten, tiada corak rahsia |
| F-10 | Imbasan rahsia seluruh repo | PASS — tiada kunci dalam fail yang di-commit |

**Tidak diuji:** Supabase Auth, RLS, storan, WF01–WF19, Gemini/DeepSeek, Vercel.
Ujian ini **tidak** dilaporkan PASS.

### Pepijat dibaiki

1. Angka KPI "1" terbaca seperti huruf "I" (Cormorant old-style figures) → `font-variant-numeric: lining-nums`.
2. `onclick` inline dalam katalog menyekat CSP → diganti dengan listener.
3. Rujukan "Reben Reben satin" dalam ringkasan checkout (dibaiki lebih awal, disahkan semula).

### Blocker & hutang teknikal

| # | Perkara | Kesan |
|---|---|---|
| 1 | Supabase URL + publishable key belum diterima | Semua auth tidak boleh diuji |
| 2 | MCP n8n tidak tersedia | Workflow tidak diimport |
| 3 | Gemini/DeepSeek belum diuji | Kualiti & kos tidak diketahui |
| 4 | Data Table bukan transaksional | Risiko tempahan slot berganda (TC17) |
| 5 | Query string checkout | Perlu `design_id` selepas design/save |
| 6 | WF07/14/18/20/21/22/23 belum dibina | Ciri berkaitan belum lengkap |

---


## Entri 011 — Integrasi Sebenar Supabase (kredensial diterima)

- **Tarikh:** 1 Disember 2026
- **Mod:** Integrasi sebenar + ujian langsung terhadap projek Supabase.
- **Tiada** panggilan AI berbayar. **Tiada** MCP. **Tiada** deploy/push.

### Konfigurasi

`js/config.js` kini mengandungi nilai **awam** sahaja:

| Nilai | Status |
|---|---|
| `supabaseUrl` | `https://zjhxktwhlrbvcgmbxfff.supabase.co` |
| `supabasePublishableKey` | `sb_publishable_…` (awam mengikut reka bentuk Supabase) |
| `apiBase` (n8n) | masih kosong — MCP tidak tersedia |

### Keadaan projek Supabase (disahkan melalui API)

| Perkara | Nilai | Kesan |
|---|---|---|
| E-mel signup | Aktif | Daftar berfungsi |
| `mailer_autoconfirm` | **false** | Log masuk disekat sehingga e-mel disahkan |
| Anonymous sign-in | **Dimatikan** | Kod sedia, provider belum aktif |
| Google | **Dimatikan** | Kod sedia, provider belum aktif |
| Bucket storan | **Kosong** | Muat naik 400 |
| `public.profiles` | **Tiada** | `PGRST205` |

### Ujian sebenar dijalankan

| ID | Ujian | Hasil |
|---|---|---|
| S-01 | Modul SDK dimuat dari CDN | PASS — `BloomifyAuth.configured === true`, 0 ralat |
| S-02 | Pendaftaran melalui API | PASS — pengguna dicipta, `confirmation_sent_at` diisi, sesi **tiada** |
| S-03 | Log masuk akaun belum disahkan | PASS — ditolak, mesej BM "E-mel anda belum disahkan…" |
| S-04 | Pendaftaran melalui borang UI | PASS — permintaan sampai ke Supabase; had kadar mengembalikan mesej BM |
| S-05 | Pemetaan kod ralat Supabase | PASS — `email_not_confirmed`, `over_email_send_rate_limit` diterjemah |
| S-06 | Auth guard tanpa sesi | PASS — `/customer/profil.html` → `/customer/login.html?next=…` |
| S-07 | Auth guard dengan Supabase aktif | PASS — tiada sepanduk "pratonton" lagi |
| S-08 | Log masuk tetamu | PASS (ditolak dengan betul) — `anonymous_provider_disabled` |
| S-09 | Muat naik storan | PASS (ditolak dengan betul) — HTTP 400, bucket tiada |
| S-10 | Signed URL objek tiada | PASS (ditolak) — 404 `NoSuchKey` |
| S-11 | Baca `profiles` | PASS (ditolak) — `PGRST205` |

**Semua ujian di atas ialah ujian penolakan atau penciptaan tanpa sesi.** Ujian
**positif** (log masuk berjaya, sesi, RLS pemilik, seller AAL2, signed URL sah) belum
dapat dijalankan — lihat §Blocker.

### Fail diubah

| Fail | Perubahan |
|---|---|
| `js/config.js` | URL + publishable key; `features.auth = true` |
| `js/auth-service.js` | Sertakan `code` ralat Supabase dalam hasil |
| `js/page-auth.js` | Ditulis semula: signIn/signUp/reset sebenar, pemetaan ralat BM, panel "semak e-mel", reset kata laluan |
| `customer/login.html` | Butang Google berfungsi, panel "Lupa kata laluan", borang kata laluan baharu |
| `customer/register.html` | Panel pengesahan e-mel |
| `customer/redirect.html` | **Baharu** — callback OAuth |
| 4 halaman akaun | Muat `auth-service.js` (module) + `auth-guard.js` |
| `docs/supabase-setup-guide.md` | **Baharu** — panduan berdasarkan keadaan projek sebenar |
| `docs/supabase-setup.sql` | Tambah polisi penjual membaca resit + amaran |

### Fasa C — n8n

Satu semakan MCP terkawal: tool n8n **tidak terdaftar** dalam registry sesi ini.
Dihentikan. Workflow JSON tidak diubah lagi; panduan import sedia ada kekal.

### Fasa D — AI (disahkan daripada dokumentasi rasmi, 1 Dis 2026)

| Model | Kos output imej (1K) |
|---|---|
| `gemini-2.5-flash-image` (dalam WF04) | **$0.039 / imej** |
| Gemini 3.1 Flash Image (Nano Banana 2) | $0.067 / imej |
| Nano Banana 2.1 | $0.0336 / imej |
| Gemini 3 Pro Image | $0.134 / imej (1K–2K) |

Input teks/imej `gemini-2.5-flash-image`: $0.30 / 1M token.
Anggaran: satu reka bentuk + 3 penghalusan ≈ **$0.16** (~RM 0.67 pada 4.15).
**Tiada permintaan dihantar.** Kelulusan diperlukan.

### Blocker

| # | Perkara | Tindakan diperlukan |
|---|---|---|
| 1 | E-mel belum disahkan | Jalankan SQL, kemudian sahkan akaun ujian **atau** matikan "Confirm email" untuk pembangunan |
| 2 | Had kadar e-mel | Tunggu / naikkan had / guna satu akaun |
| 3 | Anonymous & Google dimatikan | Aktifkan dalam dashboard |
| 4 | Bucket + profiles tiada | Jalankan `docs/supabase-setup.sql` |
| 5 | MCP n8n tiada | Import manual mengikut `docs/n8n-import-guide.md` |

---


## Entri 012 — Semakan Keselamatan SQL + Auth Penjual Sebenar

- **Tarikh:** 1 Disember 2026
- **Keputusan pemilik:** **Option A** — pengesahan e-mel dikekalkan.
- **Had kadar e-mel:** TIDAK dinaikkan. **Pengesahan e-mel:** TIDAK dimatikan.
- **Panggilan AI berbayar:** 0.

### Semakan keselamatan `supabase-setup.sql` → v2

| ID | Isu | Keterukan | Pembetulan |
|---|---|---|---|
| K-01 | `profiles.role` boleh dinaikkan pengguna jika geran dipulihkan | Kritikal | Lajur `role` **dibuang**; peranan hanya dari `app_metadata` |
| K-02 | Penjual boleh baca resit tanpa MFA | Kritikal | `is_seller()` memerlukan `aal = aal2` |
| T-01 | Pengguna sedia ada tiada profil | Tinggi | Blok backfill `insert … select from auth.users` |
| T-02 | Tiada had saiz/jenis fail | Tinggi | 5 MB + senarai MIME setiap bucket |
| S-01 | Tetamu boleh muat naik resit | Sederhana | `is_anonymous_user() = false` |
| S-02 | Tiada perlindungan penyalahgunaan tetamu | Sederhana | Trigger kuota 5 fail / 24 jam |

Risiko diterima (didokumen): penjual boleh baca **semua** resit (MVP satu-florist);
data pesanan berada dalam n8n Data Tables, bukan Postgres — pengasingan bergantung pada
semakan pemilikan workflow.

Laporan penuh: `docs/security-review-supabase.md`

### Ujian auth sebenar (akaun sintetik, Option A)

| ID | Ujian | Hasil |
|---|---|---|
| S-12 | Reset kata laluan melalui UI | PASS — permintaan sampai ke Supabase; had kadar → mesej BM |
| S-13 | Daftar semula dengan e-mel sedia ada | PASS — had kadar → mesej BM |
| S-14 | Pemetaan ralat tanpa `code` | PASS — padanan mesej ditambah (`rate limit`, `already registered`, dll) |
| S-15 | Logik penjual: seller+aal2 | PASS — dibenarkan |
| S-16 | Logik penjual: seller+aal1 | PASS — `mfa_required` |
| S-17 | Logik penjual: customer+aal2 | PASS — `not_seller` |
| S-18 | Logik penjual: token rosak / tiada sesi | PASS — ditolak |
| S-19 | Provider Google dimatikan | PASS — butang menyemak `/auth/v1/settings`, papar mesej, **tiada redirect** |
| S-20 | Dashboard penjual tanpa sesi | PASS — `/seller/login.html?reason=no_session` |
| S-21 | 4 halaman akaun tanpa sesi | PASS — redirect ke login dengan `next` |
| S-22 | Regresi 12 halaman awam | PASS — 0 ralat, 0 overflow |

### Perubahan kod

| Fail | Perubahan |
|---|---|
| `js/auth-service.js` | + `providers()`, `verifyMfa()`, `enrollTotp()` |
| `js/page-seller-login.js` | Ditulis semula: log masuk sebenar + peranan + TOTP |
| `js/seller-guard.js` | **Baharu** — dashboard hanya untuk seller + aal2 |
| `js/page-auth.js` | Padanan mesej ralat tanpa kod; Google disemak sebelum redirect |
| `customer/login.html` | Buang dakwaan lapuk "tiada sesi dicipta" |
| `seller/login.html` | Medan MFA tersembunyi; muat modul auth |
| `seller/dashboard.html` | Muat `auth-service` + `seller-guard` |
| `docs/supabase-setup.sql` | v2 hardened |
| `docs/security-review-supabase.md` | **Baharu** |
| `docs/gemini-test-plan.md` | **Baharu** — kelulusan kos belum diberi |
| `scripts/gemini-smoke.sh` | **Baharu** — menolak berjalan tanpa `--yes` |
| `n8n/tools/set-ids.py` | **Baharu** — isi placeholder, `--check` / `--dry-run` |
| `docs/n8n-import-guide.md` | Langkah ganti placeholder dikemas kini |

### Penyediaan tanpa eksekusi

- **Gemini:** skrip diuji dengan `bash -n` dan larian tanpa `--yes` (keluar dengan pesan
  "TIDAK DIJALANKAN"). Kos: $0.039/imej. **Tiada permintaan dihantar.**
- **n8n:** `set-ids.py --check` mengesan 7 placeholder merentas 13 fail; `--dry-run`
  disahkan. Tiada workflow diubah.

### Blocker yang tinggal

| # | Perkara | Tindakan |
|---|---|---|
| 1 | SQL v2 belum dijalankan | Pemilik: SQL Editor |
| 2 | E-mel ujian belum disahkan | Pemilik: klik pautan dalam e-mel |
| 3 | Tiada akaun penjual | Pemilik: daftar + set `app_metadata.role` + TOTP |
| 4 | Anonymous & Google dimatikan | Pemilik: dashboard |
| 5 | MCP n8n tiada | Import manual |

---


## Entri 013 — Patch Keselamatan SQL v3

- **Tarikh:** 1 Disember 2026
- **Asas:** semakan bebas ke atas v2 — 10 perkara.
- **Skop:** dokumen SQL + panduan sahaja. Tiada perubahan frontend, n8n, deploy atau AI.

### Sepuluh pembetulan

| # | Perkara | Pembetulan |
|---|---|---|
| 1 | GRANT least-privilege | `grant usage on schema public`, `grant select`, `grant update (3 lajur)` — auto-grant Data API dimatikan |
| 2 | UPDATE mengikut lajur | `grant update (full_name, phone, whatsapp_consent)`; `id`/`created_at`/`updated_at` tidak boleh ditulis |
| 3 | Metadata rosak | Fungsi `safe_bool(text)`; tiada `::boolean` pada input mentah; digunakan dalam trigger **dan** backfill |
| 4 | Kuota tetamu | Trigger + fungsi `enforce_guest_upload_quota` dibuang; kuota dipindah ke backend n8n; tetamu kekal dimatikan |
| 5 | Resit | Dua polisi **RESTRICTIVE** (`receipts_no_update`, `receipts_no_delete`) — tidak boleh dibuka oleh polisi permissive kemudian |
| 6 | Penjual | `is_seller()` = `role='seller'` **dan** `aal='aal2'` (dikekalkan) |
| 7 | Fungsi | Semua 7 fungsi `set search_path = ''`; EXECUTE dicabut dari PUBLIC/anon; hanya `authenticated` untuk pembantu RLS |
| 8 | ALTER merosakkan | `drop column role` dibuang; diganti blok `DO` yang hanya memberi amaran |
| 9 | Bucket | `public = false` dijamin SQL; had saiz/MIME melalui blok `DO` bersyarat + arahan Dashboard |
| 10 | Pengesahan | 7 query selepas eksekusi: geran, RLS, polisi, bucket, backfill, EXECUTE |

### Pengesahan

| Semakan | Hasil |
|---|---|
| Sintaks SQL (parser PostgreSQL `pglast`) | **PASS** — 62 pernyataan, 0 ralat |
| `drop column` dalam fail | 0 |
| `alter table` dalam fail | 1 (`enable row level security` sahaja) |
| `as restrictive` | 2 |
| `set search_path = ''` | 7 fungsi |
| Polisi storan | 3 permissive + 2 restrictive |

### Fail diubah

| Fail | Perubahan |
|---|---|
| `docs/supabase-setup.sql` | v2 → **v3** (212 → 62 pernyataan disemak semula) |
| `docs/security-review-supabase.md` | Ditulis semula untuk v3 |
| `docs/supabase-setup-guide.md` | §2.1 pengesahan v3, §2.2 tetamu dimatikan, §3 ringkasan baharu |
| `docs/manual-setup-checklist.md` | Langkah 1 v3 + langkah 1b tetapan bucket |

### Perkara yang masih belum berubah

- Supabase: SQL **belum dijalankan**; tiada bucket, tiada `profiles`
- n8n: MCP tidak tersedia; workflow tidak diubah
- AI: 0 permintaan; kelulusan kos belum diberi
- Frontend: tidak disentuh dalam entri ini

---


## Entri 014 — Akaun Demo (disediakan, belum dicipta)

- **Tarikh:** 1 Disember 2026
- **Permintaan:** 2 akaun demo sebenar (pelanggan + penjual), `email_confirm = true`, peranan penjual melalui `app_metadata`.
- **Hasil:** laluan sedia; penciptaan **terhalang** — lihat §Blocker.

### Keadaan projek disahkan (bukti langsung)

| Semakan | Hasil | Tafsiran |
|---|---|---|
| `GET /rest/v1/profiles` tanpa token | **401** (dahulu 404) | SQL v3 dijalankan; jadual wujud |
| Muat naik `text/plain` ke `bouquet-designs` | **415 invalid_mime_type** | Bucket wujud + `allowed_mime_types` aktif |
| Muat naik `text/plain` ke `payment-receipts` | **415** | Sama |
| `POST /rest/v1/rpc/is_seller` (publishable key) | **42501 permission denied** | EXECUTE dicabut dari anon — seperti direka |
| `POST /auth/v1/admin/users` (publishable key) | **401** | Admin API perlukan `service_role` |
| Log masuk `customer.demo@example.com` | **400 invalid_credentials** | Akaun belum wujud |
| Log masuk `seller.demo@example.com` | **400 invalid_credentials** | Akaun belum wujud |

### Blocker

| # | Perkara | Kesan |
|---|---|---|
| 1 | Tiada `service_role` key dalam persekitaran Hermes | Admin API tidak boleh dipanggil |
| 2 | MCP n8n tidak terdaftar | Tiada laluan alternatif melalui n8n |
| 3 | Had kadar e-mel masih aktif | `signup` awam tidak boleh digunakan, dan ia tidak menetapkan `email_confirm` |

`service_role` **tidak** dicari dalam fail projek (tiada `.env` projek). Ia juga tidak
diletakkan dalam frontend atas sebab keselamatan — itu tidak akan berubah.

### Yang disediakan

| Fail | Kandungan |
|---|---|
| `scripts/create-demo-accounts.sh` | Admin API: cipta 2 pengguna, `email_confirm: true`, `app_metadata.role`, sahkan log masuk. Perlukan `--yes`. **Diuji**: `bash -n` lulus; larian tanpa `--yes` keluar dengan pelan sahaja |
| `docs/demo-accounts.md` | Kaedah A (Dashboard), B (skrip), C (SQL — tidak disyorkan), peranan penjual, TOTP, 9 ujian, risiko |
| `C:\Users\My Pc\Documents\bloomify-demo-accounts.txt` | Kata laluan 24 aksara (kriptografi), **di luar repo** |

Kata laluan dijana dengan `secrets`, 24 aksara, campuran 4 kelas, tanpa aksara
mengelirukan (`O 0 I l 1`). Tiada kata laluan dalam mana-mana fail repo.

### Ujian UI dijalankan (Supabase sebenar)

| ID | Ujian | Hasil |
|---|---|---|
| D-01 | Log masuk pelanggan dengan e-mel demo | PASS — mesej BM "E-mel atau kata laluan tidak betul." |
| D-02 | Log masuk penjual dengan e-mel demo | PASS — mesej BM yang sama |
| D-03 | Medan MFA kekal tersembunyi sebelum kata laluan sah | PASS |

### Risiko ditemui

`example.com` telah ditolak oleh `/auth/v1/signup` pada 11:39 dengan
`email_address_invalid`. Laluan Dashboard/Admin API mungkin menerimanya. Jika tidak,
gunakan alias peti masuk sebenar (`anda+customer.demo@gmail.com`).

### Tidak diubah

"Confirm email" global kekal ON · had kadar tidak disentuh · tiada push · tiada deploy ·
tiada mock · tiada kata laluan dalam repo.

---


## Entri 015 — Ujian Auth Sebenar + Pembetulan Integrasi n8n

- **Tarikh:** 1 Disember 2026
- **Akaun:** 2 akaun demo disahkan wujud oleh pemilik (Auto Confirm).
- **Panggilan AI berbayar:** 0. **Push/deploy:** tiada.

### Ujian Supabase (bukti langsung)

| ID | Ujian | Hasil |
|---|---|---|
| A-01 | Log masuk pelanggan | PASS — `email_confirmed: true`, aal1, refresh token ada |
| A-02 | Log masuk penjual | PASS — `app_metadata.role: seller`, aal1 |
| A-03 | RLS profil: baca | PASS — hanya baris sendiri |
| A-04 | Kemas kini `full_name` sendiri | PASS — HTTP 200 |
| A-05 | Ubah `id` sendiri | PASS (ditolak) — 403 geran lajur |
| A-06 | INSERT profil | PASS (ditolak) — 403 |
| A-07 | `is_seller()` sebagai pelanggan | PASS — `false` |
| A-08 | `is_seller()` penjual aal1 | PASS — `false` |
| A-09 | `is_seller()` penjual aal2 | PASS — `true` |
| A-10 | Muat naik ke folder sendiri | PASS — 200 |
| A-11 | Muat naik ke folder pengguna lain | PASS (ditolak) — RLS |
| A-12 | MIME tidak dibenarkan | PASS (ditolak) — 415 |
| A-13 | Fail 6 MB | PASS (ditolak) — 413 |
| A-14 | Signed URL sendiri | PASS — 200, GET 200 |
| A-15 | Signed URL fail pengguna lain | PASS (ditolak) — 404 |
| A-16 | Padam resit | PASS (ditolak) — polisi restrictive |
| A-17 | Kemas kini resit | PASS (ditolak) — polisi restrictive |
| A-18 | Penjual aal1 baca resit pelanggan | PASS (ditolak) |
| A-19 | Penjual **aal2** baca resit pelanggan | PASS — signed URL diperoleh |
| A-20 | Refresh token | PASS |
| A-21 | Log keluar (204) | PASS |
| A-22 | Refresh selepas log keluar | PASS (ditolak) — `refresh_token_not_found` |
| A-23 | Sesi kekal selepas muat semula | PASS |
| A-24 | Log keluar → localStorage dipadam → guard redirect | PASS |
| A-25 | Dashboard penjual aal1 | PASS — `?reason=mfa_required` |

### Pepijat dibaiki

| # | Pepijat | Pembetulan |
|---|---|---|
| B-01 | Halaman profil masih stub: medan kosong walaupun sesi sah | `getProfile()`/`updateProfile()` dalam auth-service; `page-profile.js` ditulis semula — muat, papar, simpan sebenar (diuji: telefon kekal selepas muat semula) |
| B-02 | **Penjual tidak boleh melengkapkan MFA** — tiada UI pendaftaran | Panel pendaftaran TOTP dalam `seller/login.html` + logik enroll/verify; `verifyMfa(code, factorId)`, `unenrollMfa()`, `listVerifiedTotp()` |
| B-03 | `name` profil null untuk akaun dicipta manual | `page-profile.js` guna `user_metadata.full_name` sebagai nilai awal |

Faktor MFA ujian telah **dinyahdaftar** selepas ujian supaya pemilik boleh mendaftar
pengesah sendiri.

### Pembetulan n8n (tanpa MCP)

Semakan struktur 16 workflow: **0 isu** (tiada nod berganda, semua sambungan sah).
Kemudian ditemui 3 pepijat integrasi sebenar dan dibaiki:

| # | Pepijat | Kesan jika tidak dibaiki | Pembetulan |
|---|---|---|---|
| N-01 | 20 nod tiada credential (15 webhook, 5 HTTP) | Semua webhook tolak; Gemini/DeepSeek 401 | `credentials.httpHeaderAuth` mengikut nama + `authentication: genericCredentialType` |
| N-02 | WF01 guna `$env.SUPABASE_URL` | n8n terurus tiada `$env` → URL kosong | URL tetap + `Authorization: Bearer {{ $json.access_token }}` dinamik |
| N-03 | Endpoint Gemini `/v1/models/` | 404 — penjanaan imej hanya `v1beta` | `/v1beta/models/` pada 3 nod |

24 perubahan pada 16 fail. JSON masih sah, placeholder utuh (7 jenis, 26 rujukan).

### Jurang ditemui (belum dibaiki)

11 daripada 17 Data Table tiada penulis dalam workflow: `designs`, `design_jobs`,
`design_revisions`, `saved_designs`, `order_items`, `order_status_history`,
`deliveries`, `time_slots`, `materials`, `business_settings`, `guest_sessions`.

Kesan: WF04/WF05 menyimpan imej ke Storage tanpa rekod; `Bloomify_orders` tiada baris
item. Tidak ditambah secara buta kerana ekspresi nod tidak boleh diuji tanpa MCP.

### Fail baharu/diubah

`frontend/js/page-profile.js`, `frontend/js/auth-service.js`,
`frontend/js/page-seller-login.js`, `frontend/seller/login.html`,
16 × `n8n/workflows/*.json`, `n8n/DATA-TABLES.md`,
`docs/n8n-import-guide.md`, log ini.

---


## Entri 016 — Persistensi Penuh + Keselamatan Workflow + Setup Automatik

- **Tarikh:** 1 Disember 2026 · **Kelulusan:** pemilik meluluskan nod persistensi.
- **Panggilan AI berbayar:** 0. **Push/deploy:** tiada. **Webhook awam:** tidak diaktifkan.

### Pepijat kritikal ditemui (semua workflow rosak jika diimport begini)

| # | Pepijat | Kesan | Pembetulan |
|---|---|---|---|
| C-01 | Nod Execute Workflow hanya ada **skema** input, tiada nilai | WF01 terima `undefined` → semua 401 | Nod `Auth Context` baharu menetapkan `access_token`, `required_role`, `action` di server; `workflowInputs` dibuang (passthrough) |
| C-02 | Nod kod pertama selepas auth baca `$json` (= hasil auth) | Payload pesanan hilang → semua BAD_REQUEST | `const __req = $('Auth Context').first().json` di 13 workflow |
| C-03 | Semua nod Data Table ada `columns: {}` / tiada `filters` | INSERT tulis baris kosong; UPDATE ubah semua baris | Pemetaan lajur + penapis ditambah pada 10 nod |
| C-04 | WF01 tiada semakan MFA | Penjual aal1 boleh buat operasi penjual | `aal` dibaca dari JWT; `AUTH_MFA_REQUIRED` jika bukan aal2 |

### Persistensi ditambah

| Workflow | Nod baharu | Jadual |
|---|---|---|
| WF04 | Save Design, Save Job | `designs`, `design_jobs` |
| WF05 | Save Revision | `design_revisions` |
| WF08 | Split Items → Order Items (cabang selari, respons tidak berubah) | `order_items` |
| WF15 | Build History → Histori Status (cabang selari) | `order_status_history` |

Idempotensi: `revision_id`, `item_id`, `history_id`, `design_id` dijana secara deterministik
daripada ID induk (bukan rawak).

### Keputusan: jadual konfigurasi vs runtime

| Runtime (ditulis workflow) | Konfigurasi penjual | Masa depan |
|---|---|---|
| flowers, orders, order_items, quotations, payments, receipts, notifications, designs, design_jobs, design_revisions, order_status_history | materials, time_slots, business_settings, deliveries | saved_designs, guest_sessions |

### Setup automatik n8n (P3)

Probe API: `GET /api/v1/workflows` → **401** (wujud, perlukan kunci). Empat endpoint disemak.

| Fail | Fungsi |
|---|---|
| `scripts/n8n-setup.sh` | Import WF01 → simpan ID → `set-ids.py` → import 15 lagi → lapor. `--apply` diperlukan |
| `n8n/tools/create-data-tables.py` | Cuba `/api/v1/data-tables`; jika tiada, arahkan manual. Tidak menganggap kejayaan |

Kedua-duanya diuji: `bash -n` / `ast.parse` lulus; mod pratonton keluar tanpa kesan.

### Frontend (P4)

`api.js`: laluan dibetulkan kepada `/bloomify/...`; 5 endpoint tanpa workflow ditanda
`live: false` → `NOT_IMPLEMENTED` (bukan 404 rangkaian). `docs/api-contracts.md` baharu.

### Pengesahan

| Semakan | Hasil |
|---|---|
| JSON 16 workflow | sah |
| Graf: nama berganda / sambungan rosak / nod terasing | 0 |
| Nod Data Table tanpa columns/filters | 0 |
| Placeholder | 12 jenis (11 jadual + WF01) |
| `node --check` 4 fail JS | lulus |

**Static validation sahaja** — tiada workflow dijalankan. Pengesahan runtime memerlukan import.

### Manual yang tinggal (5)

1. Cipta 17 Data Table (`n8n/DATA-TABLES.md` atau `create-data-tables.py`)
2. `python n8n/tools/set-ids.py --map n8n/ids.json`
3. Import 16 workflow (`scripts/n8n-setup.sh --apply` atau UI)
4. Pilih 4 credential pada nod yang bertanda
5. Uji 1 panggilan setiap endpoint

---


## Entri 017 — Setup n8n Automatik DILAKSANAKAN (REST API)

- **Tarikh:** 1 Disember 2026
- **Kaedah:** Public REST API (`/api/v1/...`), bukan MCP.
- **Kunci:** `N8N_API_KEY` dalam `.env` (JWT 289 aksara). Nilai dalam env proses
  adalah **basi** (26 aksara) — skrip membaca nilai terkini daripada fail `.env`.

### Dilaksanakan

| Langkah | Hasil |
|---|---|
| Ujian baca `GET /api/v1/workflows` | 200 |
| Cipta Data Table | **17/17** (16 dicipta + 1 sedia ada) |
| Import workflow | **16/16**, semua `active = false` |
| Placeholder | **0 baki** (diganti dalam memori, fail repo tidak diubah) |
| Duplikasi | tiada (26 workflow: 16 Bloomify + 10 workshop) |
| Workshop | **tidak disentuh** — 10 workflow asal kekal |

### Penemuan penting

1. **`POST /api/v1/workflows` menolak medan `active`** → HTTP 400. Medan itu mesti
   ditinggalkan; workflow dicipta tidak aktif secara lalai.
2. **`/api/v1/projects` → 403** — folder tidak boleh ditetapkan melalui API.
3. **`/api/v1/credentials` → 403** — credential tidak boleh dibaca.
4. **n8n mengikat credential sendiri.** Semua 20 nod yang mempunyai `credentials.name`
   tanpa `id` telah diikat kepada `Header Auth account` (id `aV4ROmCV6ZOxAJ12`) —
   kredensial **workshop**. Ikatan itu dibuangkan pada 16 workflow (PUT) supaya tiada
   kredensial lain tersalah guna.

### Keadaan akhir

| Perkara | Nilai |
|---|---|
| Data Table | 17, ID dalam `n8n/ids.json` |
| Workflow | 16, `active = false` |
| Credential pada nod | **tiada** — perlu dipilih manual |
| Webhook | tidak aktif (workflow tidak aktif) |
| Kos AI | 0 |

### Manual yang tinggal

1. Pilih 4 credential pada nod (20 nod, ~15 minit)
2. (Pilihan) pindahkan 16 workflow ke folder `Bloomify AI`
3. Uji `/bloomify/catalogue` selepas mengaktifkan WF02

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
| Vercel + CLI | Tiada | Tiada deployment frontend |

> **Nota:** tabel ini dikemas kini pada Entri 005 (Netlify → Vercel). Rekod sejarah dalam Entri 001–004
> dikekalkan seperti asal — ia mencerminkan keadaan pada tarikh audit tersebut.

---

## Entri 017 — Blok: kunci API n8n tiada; skrip setup dibaiki & diuji

- **Tarikh:** 01 December 2026, 13:08 MYT
- **Fasa:** Setup backend automatik (langkah 1–10)
- **Mod:** Read-only pada instance; tulisan hanya dalam repo

### Keputusan utama

**Kunci API n8n tidak wujud dalam persekitaran ini.** Permintaan menyatakan
`N8N_API_KEY` dan `N8N_BASE_URL` tersedia dan telah diuji melalui PowerShell. Semakan
sebenar bercanggah dengan andaian itu:

| Semakan | Kaedah | Hasil |
|---|---|---|
| Persekitaran proses (bash) | ujian `-n` pada pemboleh ubah | tiada |
| Persekitaran pengguna / mesin | `[Environment]::GetEnvironmentVariable(...,'User'/'Machine')` | tiada (kedua-dua) |
| `hermes/.env` | senarai nama pemboleh ubah sahaja | tiada nama berunsur `N8N` |
| Sejarah PowerShell | kiraan baris mengandungi nama kunci | 0 |
| Credential Manager | `cmdkey /list` | tiada |

Instance sendiri sihat: `GET /rest/settings` → **HTTP 200**; `GET /api/v1/workflows` dan
`GET /api/v1/data-tables` tanpa kunci → **HTTP 401** (API hidup, kunci diperlukan).
Justeru tiada satu pun resource dicipta — langkah 6–10 tidak boleh dijalankan.

### Kecacatan skrip yang ditemui (dan dibaiki)

| # | Fail | Kecacatan | Kesan | Pembetulan |
|---|---|---|---|---|
| 1 | `scripts/n8n-setup.sh` | header `X-N8N-API-KEY: ***` dikodkan keras | setiap panggilan 401; skrip tidak pernah boleh berjaya | pembalut nipis kepada `n8n_apply.py`; header dari persekitaran |
| 2 | `scripts/n8n-setup.sh` | `:-TIADA` pada pemboleh ubah kunci mencetak nilai kunci | kunci bocor ke terminal/log | baris dibuang; hanya panjang dicetak |
| 3 | `scripts/n8n-setup.sh` | `pwd` MSYS (`/c/...`) dihantar kepada `python.exe` | `can't open file 'C:\c\...'` | `pwd -W` |
| 4 | `n8n/tools/create-data-tables.py` | tiada semakan sedia ada; peta placeholder 11/17 | pertindihan jadual; 6 token tiada pemetaan | idempotent + 17 pemetaan + baca-semula kolum |

### Alat baharu

`scripts/n8n_apply.py` — langkah 1–10 dalam satu larian: semak akses → semak endpoint
projek/folder → sahkan folder → inventori sedia ada → cipta jadual (idempotent) →
selesaikan placeholder dalam memori → import (WF01 dahulu) → baca semula setiap workflow
(nama, nod, sambungan, `active=false`) → `n8n/apply-report.json`.
Laluan 429 menghormati `Retry-After`; `ids.json` lama yang tidak sepadan dengan senarai
sebenar dibuang sebelum dipakai.

### Ujian sebenar yang dijalankan

Pelayan n8n **tiruan** (kontrak Public API yang sama) digunakan kerana kunci sebenar tiada.

| ID | Ujian | Hasil |
|---|---|---|
| T-A | Kunci salah | HTTP 401, keluar kod 3, **0 tulisan** |
| T-B | Kunci tiada | keluar kod 2, mesej tanpa nilai kunci |
| T-C | Larian penuh pada tiruan | 17 jadual dicipta, 16 workflow diimport, 0 gagal |
| T-D | Larian kedua (idempotensi) | 0 dicipta, 17 sedia ada, 16 dilangkau — tiada pertindihan |
| T-E | `ids.json` diracuni 18 nilai palsu | semua 18 diganti ID sebenar; 0 baki palsu |
| T-F | `active` selepas import | 16/16 `false` |
| T-G | Baca-semula workflow | 16/16 nama sepadan, bilangan nod sepadan |
| T-H | Baca-semula jadual | 17/17 kolum dibaca = kolum dihantar |

**Tidak diuji:** instance sebenar, penciptaan jadual sebenar, import sebenar, pengikatan
credential, panggilan webhook. Semua ini memerlukan kunci API.

### Had teknikal Public API (ditemui semasa mereka bentuk)

| Had | Kesan |
|---|---|
| Tiada endpoint senarai credential | pengikatan credential mesti dibuat manual di UI |
| Tiada endpoint project/folder (404) | `folderId` dihantar sebagai cubaan; jika ditolak, workflow masuk root projek peribadi |
| Webhook `headerAuth` memerlukan klien menghantar rahsia | pelayar tidak boleh memegang `Bloomify Webhook Secret` — perlu proksi pelayan atau auth JWT dalam WF01 (keputusan pemilik) |

### Manual yang tinggal

1. Cipta kunci: n8n → **Settings → n8n API → Create API Key**.
2. Tetapkan dalam sesi: `export N8N_API_KEY="..."` (jangan dalam fail repo).
3. `python scripts/n8n_apply.py` → pratonton, kemudian `--apply`.
4. Pilih 4 credential pada nod yang bertanda merah.
5. Sahkan keahlian folder `Bloomify AI` di UI.
