# Semakan Keselamatan — `supabase-setup.sql`

**Tarikh:** 1 Disember 2026 · **Versi disemak:** v1 → **v2 (hardened)**
**Status:** SQL v2 sedia untuk dijalankan. Belum dijalankan pada projek.

---

## 1. Ringkasan

Semakan v1 menemui **6 isu** yang perlu dibetulkan sebelum eksekusi. Kesemuanya dibetulkan
dalam v2. Tiada isu yang memerlukan perubahan seni bina.

| Keputusan | Bilangan |
|---|---|
| Isu kritikal dibaiki | 2 |
| Isu tinggi dibaiki | 2 |
| Isu sederhana dibaiki | 2 |
| Risiko diterima (didokumen) | 2 |

---

## 2. Isu ditemui & pembetulan

### K-01 · Lajur `profiles.role` (KRITIKAL)

**Masalah:** v1 menyimpan `role` dalam jadual `profiles` dan cuba menghalang perubahan
dengan `revoke update (role)`. Itu bergantung sepenuhnya pada geran lajur; jika geran
dipulihkan secara tidak sengaja (contoh `grant all`), pengguna boleh menaikkan peranan
sendiri kepada `seller`.

**Pembetulan v2:** lajur `role` **dibuang sepenuhnya**. Sumber kebenaran tunggal ialah
`auth.users.raw_app_meta_data->>'role'`, yang **hanya** boleh ditulis oleh `service_role`.
Pengguna tidak mempunyai apa-apa untuk diubah.

```sql
alter table public.profiles drop column if exists role;
```

Fungsi `public.current_role()` membaca JWT, bukan jadual.

> **Kesan:** jika anda sudah menjalankan v1, lajur `role` akan digugurkan. Sebarang
> peranan yang anda tetapkan dalam jadual itu perlu ditetapkan semula dalam `app_metadata`.

---

### K-02 · Penjual boleh baca resit tanpa MFA (KRITIKAL)

**Masalah:** v1 membenarkan sesiapa dengan `role = seller` membaca bucket resit, walaupun
hanya `aal1` (belum lulus MFA).

**Pembetulan v2:**

```sql
create function public.is_seller() returns boolean
  select public.current_role() = 'seller' and public.current_aal() = 'aal2';
```

Polisi `receipts_seller_read` menggunakan `public.is_seller()`.

---

### T-01 · Tiada backfill untuk pengguna sedia ada (TINGGI)

**Masalah:** trigger `on_auth_user_created` hanya berjalan untuk pengguna **baharu**.
Dua akaun ujian yang telah dicipta sebelum SQL dijalankan akan kekal tanpa baris profil.

**Pembetulan v2:** blok `insert … select from auth.users on conflict do nothing`.
Pengesahan selepas jalan membandingkan `count(auth.users)` dengan `count(profiles)`.

---

### T-02 · Tiada had saiz atau jenis fail (TINGGI)

**Masalah:** bucket tanpa `file_size_limit` membenarkan fail besar; tanpa
`allowed_mime_types`, pelayar boleh memuat naik apa-apa jenis kandungan.

**Pembetulan v2:** setiap bucket ditetapkan `file_size_limit = 5 MB` dan senarai MIME
yang dibenarkan. Resit menerima PNG/JPEG/PDF; reka bentuk hanya imej.

> Had ini dikuatkuasakan oleh Supabase Storage, bukan oleh JavaScript — jadi ia tidak
> boleh dipintas dari pelayar.

---

### S-01 · Tetamu boleh memuat naik resit (SEDERHANA)

**Masalah:** polisi `receipts_owner_insert` meliputi `authenticated`, dan pengguna
anonymous juga berperanan `authenticated` dalam Postgres.

**Pembetulan v2:** tambah `and public.is_anonymous_user() = false`. Tetamu masih boleh
mereka dan menempah, tetapi muat naik resit memerlukan akaun sebenar.

---

### S-02 · Tiada perlindungan penyalahgunaan tetamu (SEDERHANA)

**Masalah:** sesi tetamu tanpa had boleh memuat naik fail berulang kali.

**Pembetulan v2:** trigger `guest_upload_quota` — maksimum **5 fail setiap 24 jam** per
`auth.uid()`. Kuota penjanaan imej (3 penghalusan) dikuatkuasakan dalam n8n, bukan di sini.

> **Nota:** log masuk tetamu **dimatikan** pada projek sekarang. Jangan aktifkan sehingga
> WF04 (kuota penjanaan) berfungsi, jika tidak tiada had kos.

---

## 3. Semakan keperluan anda

| Keperluan | Status | Bukti dalam SQL |
|---|---|---|
| Pelanggan tidak boleh akses profil pelanggan lain | ✅ | `profiles_select_own` + `using (auth.uid() = id)` |
| Pelanggan tidak boleh akses reka bentuk pelanggan lain | ✅ | `designs_owner_rw`: folder[1] = auth.uid() |
| Pelanggan tidak boleh akses resit pelanggan lain | ✅ | `receipts_owner_select`: folder[1] = auth.uid() |
| Penjual mesti ada role seller yang dipercayai | ✅ | `current_role()` dari `app_metadata` (service_role sahaja boleh tulis) |
| Penjual mesti ada MFA (aal2) | ✅ | `is_seller()` memerlukan `aal = 'aal2'` |
| Pengguna tidak boleh ubah peranan sendiri | ✅ | lajur `role` dibuang; `app_metadata` tidak boleh ditulis pengguna |
| Pengguna sedia ada dapat profil | ✅ | blok backfill |
| Tetamu dilindungi daripada penyalahgunaan | ✅ | kuota 5/24j + resit diblok untuk tetamu |
| Tiada kenaikan had kadar e-mel | ✅ | SQL tidak menyentuh Rate Limits |
| Pengesahan e-mel dikekalkan | ✅ | SQL tidak menyentuh tetapan auth |

---

## 4. Risiko yang diterima (didokumenkan)

### R-01 · Penjual boleh baca **semua** resit

Polisi `receipts_seller_read` tidak menghadkan kepada pesanan tertentu. Untuk MVP
satu-florist ini boleh diterima. Untuk berbilang penjual, hadkan mengikut `order_id`
dalam laluan objek.

### R-02 · Data perniagaan bukan dalam Supabase

Jadual pesanan, sebut harga, bayaran dan reka bentuk berada dalam **n8n Data Tables**,
bukan Postgres. RLS di sini melindungi **profil dan fail storan** sahaja.

**Implikasi:** pengasingan pesanan antara pelanggan bergantung sepenuhnya pada semakan
pemilikan dalam workflow n8n (WF09 `customer_id`, WF16 `customer_id`). Jika workflow
tersebut salah, RLS Supabase tidak akan menyelamatkannya. Ini mesti diuji semasa import
n8n.

---

## 5. Senarai semak selepas SQL dijalankan

Jalankan dalam SQL Editor:

```sql
-- 1. Tiga bucket, semua private
select id, public, file_size_limit from storage.buckets order by id;

-- 2. RLS hidup
select relname, relrowsecurity from pg_class where relname = 'profiles';

-- 3. Senarai polisi
select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects' order by policyname;

-- 4. Backfill berjaya
select (select count(*) from auth.users) as users,
       (select count(*) from public.profiles) as profiles;
```

**Jangkaan:** 3 baris bucket dengan `public = false`; `relrowsecurity = true`;
5 polisi storan; `users = profiles`.

### Ujian silang-pengguna (selepas ada 2 akaun disahkan)

| # | Ujian | Jangkaan |
|---|---|---|
| 1 | Akaun A muat naik ke `bouquet-designs/<A>/x.png` | Berjaya |
| 2 | Akaun A cuba muat naik ke `bouquet-designs/<B>/x.png` | **Ditolak** |
| 3 | Akaun A baca signed URL fail B | **Ditolak** |
| 4 | Akaun A `select * from profiles` | Hanya baris sendiri |
| 5 | Akaun A cuba padam resit sendiri | **Ditolak** (polisi delete `false`) |
| 6 | Akaun seller (aal1) baca resit | **Ditolak** (perlu aal2) |
| 7 | Akaun seller (aal2) baca resit | Berjaya |
| 8 | Tetamu muat naik resit | **Ditolak** |

---

## 6. Perkara yang SQL ini **tidak** lakukan

- Tidak mencipta akaun penjual (perlu SQL berasingan pada `auth.users`)
- Tidak mengaktifkan MFA (dashboard)
- Tidak mengaktifkan provider Google atau tetamu (dashboard)
- Tidak menyentuh Site URL, had kadar atau tetapan e-mel
- Tidak mencipta Data Table n8n
