# Senarai Semak Persediaan Manual — Bloomify AI

**Status:** semua item di bawah masih **BELUM** dibuat melainkan ditanda ✅.
Urutan penting: 1 → 2 → 3 → 4.

---

## 1. Jalankan SQL v3

- [ ] Buka Supabase → **SQL Editor**
- [ ] Tampal seluruh kandungan `docs/supabase-setup.sql`
- [ ] Klik **Run**
- [ ] Baca output query pengesahan di hujung skrip:
  - [ ] `authenticated`: SELECT + UPDATE pada **3 lajur sahaja**
  - [ ] `anon`: tiada kebenaran pada `profiles`
  - [ ] 3 bucket, `public = false`
  - [ ] polisi storan: 3 permissive + 2 restrictive
  - [ ] `tanpa_profil = 0`
  - [ ] `handle_new_user` tidak boleh dieksekusi oleh `anon`/`authenticated`

v3 **tidak** menggugurkan sebarang data. Satu-satunya `ALTER TABLE` ialah
`enable row level security`. Jika lajur `role` dikesan daripada v1, skrip hanya memberi
**amaran** — keputusan menggugurkannya kekal pada anda.

**Rujukan:** `docs/security-review-supabase.md`

---

## 1b. Tetapan bucket (jika SQL mencetak NOTICE)

- [ ] Storage → `bouquet-designs` → Settings → 5 MB, PNG/JPEG/WebP
- [ ] Storage → `design-revisions` → Settings → 5 MB, PNG/JPEG/WebP
- [ ] Storage → `payment-receipts` → Settings → 5 MB, PNG/JPEG/PDF
- [ ] Sahkan ketiga-tiganya **Private** (bukan Public)

---

## 2. Sahkan akaun ujian (Option A)

- [ ] Buka peti masuk e-mel akaun ujian yang didaftarkan
- [ ] Klik pautan pengesahan
- [ ] Kembali ke `/customer/login.html` dan log masuk

Jika e-mel tidak sampai:

- [ ] Authentication → **Users** → cari akaun → **Confirm email** (butang manual)
- [ ] Atau hantar semula dari halaman log masuk (tertakluk had kadar)

**Jangan** matikan "Confirm email". **Jangan** naikkan had kadar.

---

## 3. Cipta akaun penjual

- [ ] Daftar akaun baharu melalui `/customer/register.html` (contoh `penjual@kedai.com`)
- [ ] Sahkan e-melnya
- [ ] Tetapkan peranan:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"seller"}'::jsonb
where email = 'penjual@kedai.com';
```

- [ ] Log keluar & log masuk semula (JWT mesti dimuat semula)
- [ ] Authentication → **Multi-Factor** → aktifkan TOTP
- [ ] Log masuk `/seller/login.html` → medan kod MFA akan muncul → daftar faktor
- [ ] Sahkan dashboard dibuka

**Nota:** dashboard kini **menolak** akses tanpa `role=seller` **dan** `aal2`.
Untuk semak UI dashboard tanpa akaun penjual, gunakan SQL di atas dahulu.

---

## 4. Provider pilihan

- [ ] **Anonymous sign-ins** — **kekal DIMATIKAN**. Hanya aktifkan selepas kuota atomik
      dalam backend n8n siap (lihat `security-review-supabase.md` §1.4). Sebelum itu, satu
      sesi boleh menjana imej tanpa had (~$0.039 setiap satu).
- [ ] **Google** — Client ID/Secret + redirect
      `https://zjhxktwhlrbvcgmbxfff.supabase.co/auth/v1/callback`

Butang Google menyemak `/auth/v1/settings`; selagi provider dimatikan ia memaparkan
mesej dan **tidak** mengalihkan pengguna ke halaman ralat.

---

## 5. URL & redirect

- [ ] **Site URL:** `http://localhost:5500` (Live Server) — atau port yang anda gunakan
- [ ] **Redirect URLs:** tambah
      `http://localhost:5500/customer/login.html`
      `http://localhost:5500/customer/redirect.html`
      (dan URL Vercel kemudian)

Tanpa ini, pautan pengesahan dan reset akan membawa ke halaman ralat.

---

## 6. n8n (selepas Data Table dicipta)

- [ ] Cipta 17 Data Table mengikut `n8n/data-tables/schema.json`
- [ ] Import WF01, salin ID-nya
- [ ] `python n8n/tools/set-ids.py --check`
- [ ] Cipta `n8n/ids.json` (tidak di-commit)
- [ ] `python n8n/tools/set-ids.py --map n8n/ids.json --dry-run`
- [ ] `python n8n/tools/set-ids.py --map n8n/ids.json`
- [ ] `python n8n/tools/set-ids.py --check` → mesti "Tiada placeholder"
- [ ] Import 15 workflow selebihnya, pilih credential pada setiap nod

---

## 7. Gemini (perlukan kelulusan kos)

- [ ] Baca `docs/gemini-test-plan.md`
- [ ] Luluskan $0.039 (1 imej) — atau $0.12 (1 imej + 2 penghalusan)
- [ ] `export GEMINI_API_KEY="..."`
- [ ] `bash scripts/gemini-smoke.sh` (pratonton, tiada kos)
- [ ] `bash scripts/gemini-smoke.sh --yes` (selepas kelulusan)

---

## 8. Selepas semua di atas

Boleh diuji oleh saya tanpa tindakan tambahan:

- Log masuk berjaya, sesi, log keluar
- RLS profil (baca baris sendiri sahaja)
- Ujian silang-pengguna pada storan (8 kes dalam `security-review-supabase.md` §5)
- Penjual aal1 ditolak / aal2 dibenarkan
- Muat naik resit + signed URL
- Reset kata laluan hujung-ke-hujung
