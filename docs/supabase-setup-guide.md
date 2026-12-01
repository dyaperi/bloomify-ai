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

Ia akan mencipta:
- jadual `public.profiles` + trigger `on_auth_user_created`
- 3 bucket **private**: `bouquet-designs`, `design-revisions`, `payment-receipts`
- polisi RLS & polisi storan (pemilik folder sahaja)

Selepas itu, semak:

```sql
select id, name, public from storage.buckets;
select tablename, rowsecurity from pg_tables where schemaname = 'public';
```

Jangkaan: 3 bucket `public = false`; `profiles.rowsecurity = true`.

### 2.2 Benarkan log masuk tetamu

Authentication → **Sign In / Providers** → **Anonymous sign-ins** → **Enable**.

Tanpa ini, butang "Teruskan sebagai tetamu" akan gagal walaupun kod sudah sedia.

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

## 3. Semakan keselamatan `supabase-setup.sql`

| Perkara | Penilaian |
|---|---|
| RLS pada `profiles` | ✅ Aktif, polisi `auth.uid() = id` |
| Peranan tidak boleh diubah pengguna | ✅ `revoke update (role)` |
| Bucket private | ✅ `public = false` |
| Polisi storan ikut folder pemilik | ✅ `(storage.foldername(name))[1] = auth.uid()` |
| Resit tidak boleh dipadam | ✅ polisi delete `using (false)` |
| `security definer` pada trigger | ✅ `set search_path = public` |
| **Jurang** | Bucket **seller** tidak diberi akses baca resit. Untuk semakan bayaran, penjual memerlukan akses. Lihat §4. |

### 4. Tambahan yang diperlukan (belum dalam SQL asal)

Penjual perlu membaca resit pelanggan untuk pengesahan manual. Tambah selepas
peranan seller diwujudkan:

```sql
-- Bantuan: semak peranan daripada app_metadata
create or replace function public.is_seller()
returns boolean
language sql stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'seller', false);
$$;

create policy "receipts_seller_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-receipts' and public.is_seller());
```

**Amaran:** polisi ini membenarkan *semua* penjual membaca *semua* resit. Untuk
satu-florist MVP ia boleh diterima; untuk berbilang penjual, hadkan mengikut `order_id`.

---

## 5. Yang masih tidak dapat diuji sehingga §2 selesai

- Log masuk sebenar & pengurusan sesi
- Pengesahan e-mel hujung-ke-hujung
- Reset kata laluan
- Log masuk tetamu
- Log masuk Google
- Peranan seller & AAL2
- Muat naik resit + signed URL
