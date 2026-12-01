# Akaun Demo — Panduan Penciptaan

**Status:** skrip & arahan sedia. **Akaun BELUM dicipta** — memerlukan `service_role`
atau Dashboard (lihat §2).

> **Kata laluan TIDAK disimpan dalam repo ini.** Ia berada dalam
> `C:\Users\My Pc\Documents\bloomify-demo-accounts.txt` (di luar folder git).
> Pindahkan ke pengurus kata laluan, kemudian padam fail itu.

---

## 1. Spesifikasi akaun

| | Akaun 1 | Akaun 2 |
|---|---|---|
| Nama | Bloomify Demo Customer | Bloomify Demo Seller |
| E-mel | `customer.demo@example.com` | `seller.demo@example.com` |
| Peranan | `customer` (lalai) | `seller` (`app_metadata`) |
| MFA | tidak perlu | **TOTP wajib** (aal2) |
| `email_confirm` | `true` | `true` |
| Halaman log masuk | `/customer/login.html` | `/seller/login.html` |

Kata laluan: 24 aksara, campuran huruf besar/kecil, digit dan simbol; tiada aksara
mengelirukan (`O 0 I l 1`). Dijana secara kriptografi, unik setiap akaun.

---

## 2. Kaedah penciptaan

### Kaedah A — Dashboard (disyorkan, tiada kunci terdedah)

1. Supabase → **Authentication** → **Users** → **Add user** → **Create new user**
2. Isi:
   - **Email:** `customer.demo@example.com`
   - **Password:** tampal dari fail kredensial
   - **Auto Confirm User:** ✅ **AKTIFKAN** (ini yang menetapkan `email_confirm = true`)
   - **User Metadata:** `{"full_name":"Bloomify Demo Customer"}`
3. **Create user**
4. Ulang untuk `seller.demo@example.com` dengan
   `{"full_name":"Bloomify Demo Seller"}`
5. Tetapkan peranan penjual (§3)

> Semakan global "Confirm email" **tidak** disentuh — hanya dua akaun ini yang
> di-auto-confirm, seperti yang diminta.

### Kaedah B — Skrip Admin API (jika anda mahu automatik)

Perlu `service_role` key. **Jalankan sekali sahaja, secara tempatan.**

```bash
export SUPABASE_URL="https://zjhxktwhlrbvcgmbxfff.supabase.co"
export SERVICE_ROLE_KEY="<service_role dari Dashboard → Settings → API>"
export DEMO_CUSTOMER_PASSWORD="<dari fail kredensial>"
export DEMO_SELLER_PASSWORD="<dari fail kredensial>"

bash scripts/create-demo-accounts.sh            # pratonton
bash scripts/create-demo-accounts.sh --yes      # cipta + sahkan log masuk

unset SERVICE_ROLE_KEY DEMO_CUSTOMER_PASSWORD DEMO_SELLER_PASSWORD
```

Skrip:
- mencipta kedua-dua pengguna dengan `email_confirm: true`
- menetapkan `app_metadata.role` — `customer` dan `seller`
- mengesahkan log masuk sebenar untuk kedua-duanya
- **tidak** menyimpan kunci atau kata laluan ke mana-mana fail

**Jangan** letak `service_role` dalam `.env` projek, frontend, atau commit.

### Kaedah C — SQL terus ke `auth.users`

**Tidak disyorkan.** GoTrue menyimpan kata laluan dalam format `crypt()` dengan
`instance_id` dan baris `auth.identities`. Insert manual mudah menghasilkan akaun yang
tidak boleh log masuk. Gunakan A atau B.

---

## 3. Peranan penjual (wajib, selepas akaun wujud)

Dashboard **tidak** mendedahkan `app_metadata`. Jalankan dalam SQL Editor:

```sql
update auth.users
set raw_app_meta_data =
      coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"seller"}'::jsonb
where email = 'seller.demo@example.com';

-- sahkan
select email,
       raw_app_meta_data ->> 'role' as role,
       email_confirmed_at is not null as disahkan
from auth.users
where email in ('customer.demo@example.com','seller.demo@example.com');
```

Jangkaan: `seller.demo@example.com` → `role = seller`, `disahkan = true`.

**Penting:** akaun mesti log keluar/log masuk semula selepas ini — JWT lama tidak
mengandungi peranan baharu.

---

## 4. Sahkan profil dicipta

Trigger `handle_new_user()` mencipta baris profil secara automatik:

```sql
select u.email, p.full_name, p.created_at
from auth.users u
left join public.profiles p on p.id = u.id
where u.email in ('customer.demo@example.com','seller.demo@example.com');
```

Jangkaan: 2 baris, `full_name` terisi, tiada `null`. Jika `p.id` null, jalankan blok
backfill dalam `docs/supabase-setup.sql` §6 sekali lagi.

---

## 5. URL log masuk

| Akaun | URL (Live Server) |
|---|---|
| Pelanggan | `http://localhost:5500/customer/login.html` |
| Penjual | `http://localhost:5500/seller/login.html` |
| Dashboard penjual | `http://localhost:5500/seller/dashboard.html` (selepas MFA) |

Jika port Live Server berbeza, tukar `5500`. Pastikan URL itu ada dalam
**Site URL / Redirect URLs** Supabase.

---

## 6. MFA penjual — langkah yang tidak boleh dilangkau

Selepas log masuk pertama penjual:

1. Medan **Kod MFA (6 digit)** akan muncul selepas kata laluan diterima
2. Sistem meminta pendaftaran faktor TOTP
3. Buka aplikasi pengesah (Google Authenticator, Authy, 1Password)
4. Daftar faktor, kemudian masukkan kod 6 digit
5. `aal2` diperoleh → `/seller/dashboard.html` dibuka

Tanpa TOTP, `requireSeller()` akan kekal menolak dengan `mfa_required`. Ini **bukan**
pepijat — ia keperluan keselamatan yang diminta.

---

## 7. Ujian selepas akaun dicipta

| # | Ujian | Jangkaan |
|---|---|---|
| 1 | Log masuk pelanggan | Berjaya → `/customer/reka-saya.html` |
| 2 | Muat semula halaman | Sesi kekal (tidak log keluar) |
| 3 | Buka `/customer/profil.html` | Dibuka (bukan redirect) |
| 4 | Log keluar | Sesi tamat, halaman akaun redirect semula |
| 5 | Log masuk penjual (tanpa TOTP) | `mfa_required` — medan kod muncul |
| 6 | Log masuk penjual dengan TOTP | Berjaya → dashboard |
| 7 | Pelanggan buka `/seller/dashboard.html` | Dinilai sebagai `not_seller` → redirect |
| 8 | Kata laluan salah | Mesej BM "E-mel atau kata laluan tidak betul." |
| 9 | `select * from profiles` sebagai pelanggan | Hanya baris sendiri |

---

## 8. Risiko yang perlu diperhatikan

### 8.1 `example.com` mungkin ditolak

Pada 1 Disember 2026, `bloomify.test+…@example.com` telah ditolak oleh endpoint
`/auth/v1/signup` dengan `email_address_invalid`.

- **Dashboard / Admin API** mungkin menerima `example.com` kerana ia laluan pentadbir
- **Pendaftaran awam** (`signup`) mungkin menolaknya

Jika Dashboard menolak, gunakan alias pada peti masuk sebenar anda:

```
anda+customer.demo@gmail.com
anda+seller.demo@gmail.com
```

Kedua-duanya sintetik dari segi peranan, tetapi boleh dihantar/diterima.

### 8.2 Had kadar e-mel

Had kadar e-mel projek masih aktif (`over_email_send_rate_limit`). Penciptaan melalui
Admin API atau Dashboard **dengan Auto Confirm** tidak menghantar e-mel, jadi ia tidak
terjejas.

### 8.3 Kata laluan demo

- Jangan masukkan ke dalam `config.js`, HTML, atau mana-mana fail frontend
- Jangan commit `bloomify-demo-accounts.txt`
- Padam fail itu selepas dipindahkan ke pengurus kata laluan
- Akaun ini untuk demo; jangan gunakan semula kata laluan ini pada akaun sebenar

---

## 9. Apa yang TIDAK diubah

- "Confirm email" global kekal **ON**
- Had kadar e-mel tidak disentuh
- Tiada pengesahan palsu atau mock
- Tiada kunci atau kata laluan dalam repo
- Tiada push atau deploy
