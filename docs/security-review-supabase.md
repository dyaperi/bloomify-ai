# Semakan Keselamatan — `supabase-setup.sql`

**Tarikh:** 1 Disember 2026 · **Versi semasa:** **v3**
**Status:** sedia untuk dijalankan. **Belum dijalankan** pada projek.
**Pengesahan sintaks:** 62 pernyataan dihurai oleh parser PostgreSQL sebenar (`pglast`) — 0 ralat.

---

## 0. Sejarah versi

| Versi | Perubahan utama |
|---|---|
| v1 | Versi awal — `profiles.role`, bucket tanpa had, penjual tanpa MFA |
| v2 | Buang `role`, backfill, had fail, MFA penjual, kuota tetamu melalui trigger |
| **v3** | GRANT least-privilege, UPDATE mengikut lajur, `safe_bool`, buang trigger kuota, resit dikunci RESTRICTIVE, `search_path` dikosongkan, tiada `ALTER TABLE` merosakkan |

---

## 1. Sepuluh pembetulan v3

### 1.1 GRANT least-privilege (Data API auto-grant dimatikan)

**Masalah:** projek dicipta dengan auto-grant Data API **dimatikan**, jadi `authenticated`
tidak mempunyai kebenaran pada `public.profiles` langsung — PostgREST akan memulangkan
ralat kebenaran walaupun RLS betul.

**Pembetulan:**

```sql
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, whatsapp_consent) on public.profiles to authenticated;
revoke insert, delete, truncate, references, trigger on public.profiles from authenticated, anon;
revoke all on public.profiles from anon;
```

`anon` tidak mendapat apa-apa. `insert`/`delete` tidak diberikan kepada sesiapa.

---

### 1.2 UPDATE dihadkan kepada lajur tertentu

Geran lajur (`grant update (col, …)`) bermaksud walaupun RLS membenarkan baris,
PostgreSQL menolak penulisan ke lajur lain. `id`, `created_at`, `updated_at` tidak boleh
ditulis oleh pelanggan.

Pertahanan berlapis: RLS (`auth.uid() = id`) **dan** geran lajur. Satu lapisan gagal,
satu lagi menahan.

---

### 1.3 `whatsapp_consent` dihurai selamat

**Masalah:** `(meta->>'whatsapp_consent')::boolean` membaling ralat jika metadata
mengandungi `"yes"`, `"1"` atau objek bersarang. Ralat dalam trigger `auth.users`
menyebabkan **pendaftaran gagal sepenuhnya** — pengguna tidak boleh mendaftar.

**Pembetulan:** fungsi `public.safe_bool(text)` — petakan teks yang dikenali kepada
boolean, selebihnya `false`. Tiada `::boolean` pada input mentah.

Digunakan dalam **kedua-dua** tempat: trigger `handle_new_user()` dan blok backfill.

---

### 1.4 Trigger kuota tetamu dibuang

**Masalah:** trigger `BEFORE INSERT` pada `storage.objects` berjalan dalam konteks Storage
API. Ia (a) sukar diuji, (b) tidak atomik merentas berbilang instance n8n, (c) boleh
menyebabkan kegagalan muat naik yang sukar didiagnosis, dan (d) mengira baris dalam
`storage.objects` — jadual milik Supabase, bukan kita.

**Pembetulan:** trigger dan fungsi **dibuang** (`drop trigger if exists` — tidak
menyentuh data). Kuota dipindah ke backend yang dipercayai.

**Reka bentuk kuota di n8n (belum dilaksana):**

| Perkara | Cadangan |
|---|---|
| Jadual | `Bloomify_guest_quotas` (user_id, window_start, count) |
| Atomik | `UPDATE … SET count = count + 1 WHERE user_id = $1 AND window_start = $2 AND count < 5 RETURNING count` — satu pernyataan, tiada race |
| Jika 0 baris | Tolak dengan 429 dan mesej BM |
| Lokasi | Nod pertama selepas semakan token dalam WF04/WF08 |
| Tetamu | **Kekal dimatikan** sehingga ini siap |

**Penting:** log masuk tetamu **JANGAN** diaktifkan sebelum kuota backend wujud. Tanpa
had, satu sesi boleh menjana imej tanpa batas pada kos anda.

---

### 1.5 Resit tidak boleh diubah atau dipadam

**Masalah:** resit hanya ada polisi INSERT dan SELECT. Tiada polisi UPDATE/DELETE
bermaksud *ditolak sekarang* — tetapi polisi permissive baharu yang ditambah kemudian
(contoh `for all` yang tersilap tulis) akan **membuka semula** kedua-duanya.

**Pembetulan:** dua polisi **RESTRICTIVE**:

```sql
create policy "receipts_no_update" on storage.objects
  as restrictive for update to authenticated
  using (bucket_id <> 'payment-receipts')
  with check (bucket_id <> 'payment-receipts');

create policy "receipts_no_delete" on storage.objects
  as restrictive for delete to authenticated
  using (bucket_id <> 'payment-receipts');
```

Polisi RESTRICTIVE di-AND dengan **semua** polisi permissive. Walaupun seseorang menambah
polisi permissive yang membenarkan DELETE pada resit kemudian, yang ini tetap menolak.

Kesan sampingan yang disengajakan: bucket `bouquet-designs` dan `design-revisions` masih
boleh dipadam oleh pemilik (`bucket_id <> 'payment-receipts'` = true).

---

### 1.6 Penjual: role dipercayai + MFA (dikekalkan)

```sql
select public.current_role() = 'seller'
   and public.current_aal() = 'aal2';
```

`current_role()` membaca `auth.jwt() -> 'app_metadata' ->> 'role'`. `app_metadata` hanya
boleh ditulis oleh `service_role`. Pengguna tidak boleh menaikkan peranan sendiri — dan
kerana tiada lajur `role` dalam `profiles`, tiada permukaan untuk dicuba.

---

### 1.7 `security definer`, `search_path`, EXECUTE

| Fungsi | Sifat | `search_path` | EXECUTE |
|---|---|---|---|
| `handle_new_user()` | **security definer** | `''` (nama penuh) | Dicabut dari PUBLIC, anon, authenticated |
| `touch_updated_at()` | invoker | `''` | Dicabut dari PUBLIC, anon, authenticated |
| `safe_bool(text)` | invoker, immutable | `''` | authenticated sahaja |
| `current_role()` | invoker, stable | `''` | authenticated sahaja |
| `current_aal()` | invoker, stable | `''` | authenticated sahaja |
| `is_anonymous_user()` | invoker, stable | `''` | authenticated sahaja |
| `is_seller()` | invoker, stable | `''` | authenticated sahaja |

`search_path = ''` bermaksud objek tanpa nama skema **tidak** akan ditemui — ini
menghalang serangan `search_path` hijack (pengguna mencipta `public.now()` untuk
memintas `now()`).

Satu-satunya `security definer` ialah `handle_new_user()`, dan ia melakukan satu operasi
tetap (INSERT ke `public.profiles`) dengan semua rujukan berkelayakan penuh. Ia tidak
menerima input daripada pemanggil, jadi tiada permukaan suntikan.

**Nota EXECUTE:** ekspresi polisi RLS berjalan dengan keistimewaan pengguna yang memanggil,
jadi `authenticated` **mesti** mempunyai EXECUTE pada `is_seller()` dan
`is_anonymous_user()`. Itulah sebabnya ia diberikan.

---

### 1.8 Tiada `ALTER TABLE` merosakkan

**Masalah:** v2 mengandungi `alter table public.profiles drop column if exists role;`.
Pada projek baharu ia tidak berbahaya, tetapi ia tetap satu operasi pemusnahan yang tidak
perlu — dan berbahaya jika dijalankan pada pangkalan data yang sudah ada data.

**Pembetulan:** dibuang. Diganti dengan blok `DO` yang hanya **memberi amaran** jika lajur
`role` wujud. Tiada data digugurkan secara automatik.

Satu-satunya `ALTER TABLE` yang tinggal ialah `enable row level security` — bukan
pemusnahan.

---

### 1.9 Bucket melalui SQL minimum + Dashboard

**Perubahan:** SQL hanya menetapkan perkara kritikal untuk keselamatan
(`public = false`) dan mencipta bucket jika tiada. Had saiz/MIME ditetapkan melalui blok
`DO` **hanya jika lajur wujud**, dengan arahan Dashboard sebagai alternatif rasmi.

| Bucket | Private | Had | Jenis dibenarkan |
|---|---|---|---|
| `bouquet-designs` | ✅ | 5 MB | PNG, JPEG, WebP |
| `design-revisions` | ✅ | 5 MB | PNG, JPEG, WebP |
| `payment-receipts` | ✅ | 5 MB | PNG, JPEG, PDF |

Jika blok `DO` melaporkan `NOTICE`, tetapkan nilai di atas melalui
**Storage → bucket → Settings**.

---

### 1.10 Query pengesahan

Lapan query di hujung skrip mengesahkan: geran lajur, RLS, polisi profil, polisi storan
(termasuk yang RESTRICTIVE), bucket private, kelengkapan backfill, dan EXECUTE fungsi.

---

## 2. Semakan keperluan pemilik

| Keperluan | Status | Mekanisme |
|---|---|---|
| Pelanggan tak boleh baca profil orang lain | ✅ | RLS `auth.uid() = id` |
| Pelanggan tak boleh ubah lajur sensitif | ✅ | Geran lajur — `id`, `created_at`, `updated_at` tidak boleh ditulis |
| Pelanggan tak boleh akses reka bentuk orang lain | ✅ | folder[1] = `auth.uid()` |
| Pelanggan tak boleh ubah/padam resit | ✅ | Polisi RESTRICTIVE |
| Penjual perlu role dipercayai | ✅ | `app_metadata.role`, hanya `service_role` menulis |
| Penjual perlu MFA | ✅ | `aal2` wajib |
| Pengguna tak boleh ubah peranan | ✅ | Tiada lajur `role`; `app_metadata` tidak boleh ditulis |
| Pengguna sedia ada dapat profil | ✅ | Backfill + trigger |
| Metadata rosak tak gagalkan daftar | ✅ | `safe_bool()` |
| Kuota tetamu atomik | ⚠️ **Backend n8n** — belum dilaksana; tetamu kekal dimatikan |
| Tiada operasi pemusnahan | ✅ | `DROP` hanya pada trigger/fungsi v2; `ALTER` hanya RLS |

---

## 3. Risiko yang diterima (didokumenkan)

### R-01 · Penjual boleh baca semua resit
Polisi `receipts_seller_read` tidak menghadkan mengikut pesanan. Boleh diterima untuk MVP
satu-florist. Untuk berbilang penjual, hadkan mengikut `order_id` dalam laluan objek.

### R-02 · Data pesanan bukan dalam Supabase
Pesanan, sebut harga dan bayaran berada dalam **n8n Data Tables**. Pengasingan antara
pelanggan bergantung pada semakan pemilikan dalam WF09/WF16. RLS di sini melindungi
profil dan fail storan sahaja.

### R-03 · Tetamu tiada kuota sehingga backend siap
Mitigasi: log masuk tetamu **dimatikan** pada projek. Jangan aktifkan sebelum kuota n8n
berfungsi. Ini keputusan yang disengajakan, bukan kelalaian.

---

## 4. Senarai semak selepas SQL dijalankan

Jalankan dalam SQL Editor (juga di hujung skrip):

```sql
-- Geran: hanya SELECT + UPDATE pada 3 lajur
select grantee, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public' and table_name = 'profiles'
order by grantee, privilege_type;

-- RLS
select relname, relrowsecurity from pg_class where relname = 'profiles';

-- Polisi storan: 3 permissive + 2 restrictive
select policyname, cmd, permissive from pg_policies
where schemaname = 'storage' and tablename = 'objects' order by permissive, policyname;

-- Bucket
select id, public, file_size_limit from storage.buckets
where id in ('bouquet-designs','design-revisions','payment-receipts');

-- Backfill
select (select count(*) from auth.users) as users,
       (select count(*) from public.profiles) as profiles,
       (select count(*) from auth.users u
         where not exists (select 1 from public.profiles p where p.id = u.id)) as tanpa_profil;

-- EXECUTE fungsi
select p.proname,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_boleh,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon_boleh
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' order by p.proname;
```

**Jangkaan:** `authenticated` ada SELECT + UPDATE pada 3 lajur sahaja; `anon` tiada apa-apa;
3 bucket `public = false`; `tanpa_profil = 0`; `handle_new_user` dan `touch_updated_at`
tidak boleh dieksekusi oleh `anon` mahupun `authenticated`.

### Ujian silang-pengguna (selepas ada 2 akaun disahkan)

| # | Ujian | Jangkaan |
|---|---|---|
| 1 | A muat naik ke `<A>/x.png` | Berjaya |
| 2 | A muat naik ke `<B>/x.png` | **Ditolak** |
| 3 | A baca signed URL fail B | **Ditolak** |
| 4 | A `select * from profiles` | Hanya baris sendiri |
| 5 | A `update profiles set full_name = …` | Berjaya |
| 6 | A `update profiles set id = …` | **Ditolak** (geran lajur) |
| 7 | A padam resit sendiri | **Ditolak** (restrictive) |
| 8 | A kemas kini resit sendiri | **Ditolak** (restrictive) |
| 9 | Seller aal1 baca resit | **Ditolak** |
| 10 | Seller aal2 baca resit | Berjaya |
| 11 | Tetamu muat naik resit | **Ditolak** |

---

## 5. Perkara yang SQL ini **tidak** lakukan

- Tidak mencipta akaun penjual (SQL berasingan pada `auth.users`)
- Tidak mengaktifkan MFA (Dashboard)
- Tidak mengaktifkan Google atau tetamu (Dashboard)
- Tidak menyentuh Site URL, had kadar atau tetapan e-mel
- Tidak mencipta Data Table n8n
- Tidak melaksanakan kuota tetamu (backend n8n)
