# WF01 — Authentication Validation: Implementation Plan

**Status:** Draf untuk kelulusan. Belum dilaksanakan.
**Rujukan:** `references/technical-architecture.md`, `references/security-rules.md`, `references/testing-plan.md` (TC01, TC14, TC20).
**Lokasi n8n:** folder `Bloomify AI` (`poXAWVawHdQqPtK3`).

---

## 1. Tujuan

Satu sub-workflow yang **disahkan** setiap permintaan sebelum sebarang kerja bisnes dijalankan. Ia menjawab tiga soalan sahaja:

1. Adakah token ini sah? (authenticity)
2. Siapa pemiliknya? (identity)
3. Apakah peranan yang dibenarkan? (authorisation)

Tiada logik bisnes. Tiada baca/tulis Data Table. Tiada panggilan AI.

---

## 2. Keputusan reka bentuk: cara mengesahkan token

Supabase menyokong dua jenis signing key:

| Jenis | `alg` | JWKS endpoint | Nota |
|---|---|---|---|
| Asymmetric (disyorkan Supabase) | `ES256` / `RS256` | Memulangkan public key | Default untuk projek baharu |
| Legacy shared secret | `HS256` | **Memulangkan kosong** | Tidak disyorkan untuk production |

**Pilihan A — sahkan melalui Auth server (DISYORKAN untuk MVP)**

```
GET https://<project>.supabase.co/auth/v1/user
apikey: <publishable key>
Authorization: Bearer <user access token>
```

- HTTP 200 → token sah; body mengandungi `id`, `email`, `app_metadata`, `user_metadata`
- Selain 200 → tolak (401)
- Berfungsi untuk **kedua-dua** HS256 dan ES256 — tidak perlu tahu jenis key
- Tiada library kriptografi diperlukan; n8n hanya perlu satu HTTP Request
- Kos: satu round-trip (~50–150 ms dalam region yang sama)

**Pilihan B — sahkan JWT secara tempatan dengan JWKS**

- Perlu ambil `https://<project>.supabase.co/auth/v1/.well-known/jwks.json` dan sahkan tandatangan dalam Code node
- Lebih pantas, tetapi: (a) tiada `jose` dalam Code node n8n, (b) gagal senyap jika projek guna HS256 (JWKS kosong), (c) perlu cache key + kendali key rotation (cache ≤ 10 minit)

**Keputusan:** guna **Pilihan A** untuk MVP. Dokumen ini menganggap Pilihan A.

---

## 3. Kontrak API

**Trigger:** dipanggil sebagai sub-workflow oleh workflow lain (Execute Sub-workflow trigger) — **bukan** webhook awam.

**Input:**

```json
{
  "access_token": "<string, JWT>",
  "required_role": "customer | seller | any",
  "action": "<string, untuk log>"
}
```

**Output (berjaya):**

```json
{
  "success": true,
  "data": {
    "user_id": "<uuid>",
    "email": "<string>",
    "role": "customer | seller",
    "assurance_level": "aal1 | aal2",
    "is_anonymous": false
  },
  "request_id": "<uuid>"
}
```

**Output (gagal) — fail closed:**

```json
{ "success": false, "error": { "code": "AUTH_INVALID_TOKEN", "message": "..." }, "request_id": "<uuid>" }
```

| Kod | Maksud | HTTP (workflow pemanggil) |
|---|---|---|
| `AUTH_MISSING_TOKEN` | Tiada bearer token | 401 |
| `AUTH_INVALID_TOKEN` | Auth server menolak | 401 |
| `AUTH_FORBIDDEN_ROLE` | Peranan tidak mencukupi | 403 |
| `AUTH_MFA_REQUIRED` | Peranan seller tetapi `aal1` | 403 |
| `AUTH_UPSTREAM_ERROR` | Supabase tidak dapat dihubungi / 5xx | 503 |

---

## 4. Struktur node (cadangan)

```
Execute Sub-workflow Trigger
  → Validate Input            (Code/Set: token wujud, bukan kosong, panjang munasabah)
  → IF token tiada            → Return AUTH_MISSING_TOKEN
  → Verify Token (HTTP Request)  GET /auth/v1/user
  → IF status != 200          → Return AUTH_INVALID_TOKEN
  → Determine Role            (Code: baca app_metadata.role, default "customer")
  → IF peranan tak cukup      → Return AUTH_FORBIDDEN_ROLE
  → IF seller && aal != aal2  → Return AUTH_MFA_REQUIRED
  → Return Success
```

**Nota teknikal:**

- `app_metadata.role` **hanya** boleh ditetapkan oleh service_role di server — selamat. `user_metadata` boleh diubah pengguna — **jangan** percaya.
- `aal` dibaca daripada claim token. Token itu telah disahkan oleh Supabase dalam langkah `Verify Token`, jadi claim-nya boleh dipercayai.
- HTTP Request mesti ada timeout (10 s) dan **tidak** retry lebih 1 kali pada 5xx. Jangan retry pada 401.
- Tiada `Respond to Webhook` — trigger sub-workflow.

---

## 5. Perkara yang mesti disediakan sebelum implementasi

| # | Keperluan | Status |
|---|---|---|
| 1 | `SUPABASE_URL` projek | ❌ Tiada |
| 2 | Supabase **publishable key** | ❌ Tiada |
| 3 | Credential n8n jenis HTTP Header/Query Auth untuk Supabase | ❌ Tidak dapat disahkan (MCP down) |
| 4 | Sekurang-kurangnya satu test user (email/password) | ❌ Tiada |
| 5 | Google OAuth provider diaktifkan (untuk sign-in Google) | ❌ Tidak dapat disahkan |
| 6 | MFA (TOTP) diaktifkan untuk akaun seller | ❌ Belum |
| 7 | Folder n8n `Bloomify AI` boleh diakses | ⚠️ UNVERIFIED (MCP down) |

---

## 6. Acceptance Criteria

| ID | Kriteria | Kaedah ujian |
|---|---|---|
| AC01 | Token sah → `success:true`, `user_id` sepadan dengan Auth server | Test user sebenar |
| AC02 | Tiada token → `AUTH_MISSING_TOKEN` | Input kosong |
| AC03 | Token rosak/ditamatkan → `AUTH_INVALID_TOKEN` | String rawak + token expired |
| AC04 | Token sah tetapi peranan salah → `AUTH_FORBIDDEN_ROLE` | Token customer ke endpoint seller |
| AC05 | Seller dengan `aal1` → `AUTH_MFA_REQUIRED` | Seller tanpa MFA |
| AC06 | Seller dengan `aal2` → lulus | Seller dengan TOTP |
| AC07 | Peranan diambil dari `app_metadata`, bukan `user_metadata` | Cuba tukar `user_metadata.role` di client → mesti masih customer |
| AC08 | Supabase tidak dapat dihubungi → `AUTH_UPSTREAM_ERROR`, bukan lulus | URL tidak sah dalam ujian |
| AC09 | Tiada token/secret di-log | Semak execution log n8n |
| AC10 | Masa respons p95 < 1 s | Ukur 10 panggilan |
| AC11 | Tiada Data Table ditulis | Semak selepas ujian |
| AC12 | Workflow **tidak** diaktifkan; hanya disimpan | Semak `active: false` |

**Petakan ke testing-plan:** AC01→TC01, AC04→TC14, AC05/AC06→TC20.

---

## 7. Di luar skop WF01

- Pendaftaran/log masuk pengguna (itu Supabase Auth di frontend)
- Penciptaan profil pengguna dalam Data Table
- Quota guest session
- Sebarang notifikasi

---

## 8. Risiko

| Risiko | Kesan | Mitigasi |
|---|---|---|
| Projek guna HS256 legacy | Pilihan B tak boleh guna | Pilihan A sudah kebal — tiada perubahan |
| Supabase Auth lambat / rate limit | Latensi setiap panggilan | Timeout 10s, fail closed, pantau |
| `app_metadata.role` belum ditetapkan | Seller dilayan sebagai customer | Tetapkan semasa cipta akaun seller; uji AC04 |
| MCP 429 menyekat penciptaan WF01 | Implementasi tersekat | Selesaikan dahulu (lihat log Entri 006) |
