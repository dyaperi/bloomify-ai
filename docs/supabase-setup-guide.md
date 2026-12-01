# Supabase — Panduan Konfigurasi (disemak terhadap projek sebenar)

**Projek:** `https://zjhxktwhlrbvcgmbxfff.supabase.co`
**Tarikh semakan:** 1 Disember 2026
**Kaedah:** panggilan API awam (`/auth/v1/settings`, `/storage/v1/bucket`, `/rest/v1/profiles`)

---

## 1. Keadaan projek sekarang (disahkan)

| Perkara | Nilai sebenar | Kesannya |
|---|---|---|
| E-mel signup | **Aktif** | Daftar berfungsi |
| `mailer_autoconfirm` | **false** | **Log masuk disekat sehingga e-mel disahkan** |
| Log masuk tetamu (anonymous) | **Dimatikan** | `anonymous_provider_disabled` |
| Google provider | **Dimatikan** | `provider_disabled` |
| Bucket storan | **Kosong (`[]`)** | Muat naik gagal (HTTP 400) |
| Jadual `public.profiles` | **Tiada** | `PGRST205` |

Ujian sebenar yang telah dijalankan:

| Ujian | Hasil |
|---|---|
| Cipta akaun melalui `/auth/v1/signup` | ✅ Pengguna dicipta (`5a5d12f6…`), `confirmation_sent_at` diisi, **tiada sesi** |
| Log masuk akaun belum disahkan | ✅ Ditolak — `email_not_confirmed` |
| Cipta akaun kedua | ⚠️ `over_email_send_rate_limit` |
| Log masuk tetamu | ✅ Ditolak — `anonymous_provider_disabled` |
| Muat naik ke `payment-receipts` | ✅ Ditolak — HTTP 400 |
| Signed URL objek tiada | ✅ Ditolak — 404 `NoSuchKey` |
| Baca `profiles` | ✅ Ditolak — `PGRST205` |

---

## 2. Langkah manual yang WAJIB (urutan)

### 2.1 Jalankan SQL

Supabase → **SQL Editor** → tampal kandungan `docs/supabase-setup.sql` → Run.

**Versi semasa: v3.** Skrip ini selamat dijalankan berulang dan **tidak** menggugurkan
data. Ia mencipta:

- jadual `public.profiles` (tanpa lajur `role`) + trigger `on_auth_user_created`
- **GRANT eksplisit** — perlu kerana auto-grant Data API dimatikan semasa projek dicipta:
  `authenticated` dapat `SELECT` dan `UPDATE` pada 3 lajur sahaja; `anon` tidak dapat apa-apa
- 3 bucket **private**: `bouquet-designs`, `design-revisions`, `payment-receipts`
- polisi RLS + polisi storan (pemilik folder sahaja)
- 2 polisi **RESTRICTIVE** yang mengunci resit daripada diubah atau dipadam
- backfill profil untuk pengguna sedia ada
- 8 query pengesahan di hujung skrip

Skrip akan mencetak hasil query pengesahan secara automatik. Semak:

| Semakan | Jangkaan |
|---|---|
| `column_privileges` | `authenticated`: SELECT + UPDATE pada `full_name`, `phone`, `whatsapp_consent` sahaja |
| `pg_class` | `profiles.rowsecurity = true` |
| `pg_policies` | 3 permissive + 2 restrictive pada `storage.objects` |
| `storage.buckets` | 3 baris, `public = false` |
| kiraan | `users = profiles`, `tanpa_profil = 0` |

Jika blok bucket mencetak `NOTICE` tentang had fail, tetapkan melalui
**Storage → bucket → Settings**: 5 MB; PNG/JPEG/WebP untuk bucket reka bentuk,
PNG/JPEG/PDF untuk resit.

### 2.2 Log masuk tetamu — **KEKAL DIMATIKAN**

`Anonymous sign-ins` mesti **kekal dimatikan** buat masa ini.

Sebab: kuota penjanaan imej belum dikuatkuasakan. Tanpa had, satu sesi tetamu boleh
menjana imej tanpa batas pada kos anda (~$0.039 setiap satu).

Kuota tetamu akan dilaksanakan dalam backend n8n (lihat
`docs/security-review-supabase.md` §1.4). Hanya selepas itu provider ini boleh diaktifkan.

Kod frontend sudah sedia; ia akan memaparkan mesej jelas selagi provider dimatikan.

### 2.3 Google (pilihan, untuk MVP)

Authentication → Providers → Google → aktifkan + isi Client ID/Secret daripada
Google Cloud Console. Redirect URI:
`https://zjhxktwhlrbvcgmbxfff.supabase.co/auth/v1/callback`

### 2.4 E-mel pengesahan — pilih satu

**Pilihan A (produksi — disyorkan):** biarkan pengesahan diaktifkan.
- Tambah **Site URL** = `http://localhost:5500` (pembangunan) dan URL Vercel (produksi)
- Tambah **Redirect URLs** yang sama + `/customer/login.html`

**Pilihan B (pembangunan sahaja):** Authentication → **Email** → matikan
**Confirm email**. Ini membolehkan ujian log masuk segera.

> Jangan matikan pengesahan e-mel dalam produksi.

### 2.5 Had kadar e-mel

Authentication → **Rate Limits**. Had lalai mencetuskan `over_email_send_rate_limit`
selepas beberapa pendaftaran. Untuk ujian berulang, gunakan **satu** akaun ujian dan
tambah hanya apabila perlu, atau naikkan had sementara.

### 2.6 Peranan penjual + MFA

```sql
-- Ganti dengan e-mel penjual sebenar
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"seller"}'::jsonb
where email = 'penjual@kedai.com';
```

Kemudian: Authentication → **Multi-Factor** → aktifkan TOTP.
Akaun penjual mesti mendaftar faktor TOTP sebelum `aal2` diperoleh.

---

## 3. Ringkasan keselamatan v3

Semakan penuh: **`docs/security-review-supabase.md`**

| Perkara | Status |
|---|---|
| RLS pada `profiles` | ✅ `auth.uid() = id` |
| Peranan tidak boleh diubah pengguna | ✅ Tiada lajur `role`; peranan hanya dari `app_metadata` |
| UPDATE dihadkan | ✅ Geran lajur: `full_name`, `phone`, `whatsapp_consent` |
| Bucket private | ✅ `public = false` |
| Polisi storan ikut folder pemilik | ✅ `(storage.foldername(name))[1] = auth.uid()` |
| Resit tidak boleh diubah/dipadam | ✅ Polisi RESTRICTIVE |
| Penjual baca resit | ✅ `is_seller()` = role seller **dan** aal2 |
| `security definer` | ✅ Hanya `handle_new_user()`; `search_path = ''`; EXECUTE dicabut |
| Kuota tetamu | ⚠️ Backend n8n — **tetamu kekal dimatikan** |

**Tiada langkah SQL tambahan diperlukan** untuk akses penjual — v3 sudah mengandungi
`is_seller()` dan polisi `receipts_seller_read`.

---

## 5. Yang masih tidak dapat diuji sehingga §2 selesai

- Log masuk sebenar & pengurusan sesi
- Pengesahan e-mel hujung-ke-hujung
- Reset kata laluan
- Log masuk tetamu
- Log masuk Google
- Peranan seller & AAL2
- Muat naik resit + signed URL
