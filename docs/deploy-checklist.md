# Deployment Readiness — GitHub & Vercel

**Status:** sedia dari segi konfigurasi. **Belum push, belum deploy.**

## 1. Sebelum push

- [ ] `git status` bersih
- [ ] Imbasan rahsia: `grep -rn "service_role\|AIza\|sk-\|sb_secret" frontend/` → kosong
- [ ] `frontend/js/config.js` hanya mengandungi **publishable** key
- [ ] `n8n/ids.json` dalam `.gitignore` (ya)
- [ ] `bloomify-demo-accounts.txt` di luar repo (ya)

## 2. Push (selepas kelulusan)

```bash
git push origin main
```

10 commit akan dihantar. `docs/` dan `n8n/` **tidak** didedahkan kerana Root Directory = `frontend`.

## 3. Vercel

| Tetapan | Nilai |
|---|---|
| Root Directory | `frontend` |
| Framework | Other |
| Build Command | (kosong) |
| Output Directory | (kosong) |
| Node | tidak digunakan |

- [ ] Import repo → tetapkan Root Directory
- [ ] Deploy
- [ ] Uji `/`, `/customer/katalog.html`, `/seller/login.html`

## 4. Selepas deploy

- [ ] Tambah URL Vercel ke Supabase **Site URL** dan **Redirect URLs**
- [ ] Uji log masuk pelanggan di URL produksi
- [ ] Uji log masuk penjual + TOTP
- [ ] Sahkan `/seller/dashboard.html` redirect tanpa sesi
- [ ] Sahkan `robots.txt` menyekat `/seller/`
- [ ] CSP: `cdn.jsdelivr.net` mesti dibenarkan (Supabase SDK)

## 5. Yang TIDAK boleh dilakukan sebelum import n8n

- API awam (15 endpoint) — webhook belum wujud
- Penjanaan imej AI
- Pesanan, sebut harga, bayaran

## 6. Rahsia — di mana ia boleh berada

| Rahsia | Lokasi dibenarkan |
|---|---|
| `service_role` | n8n credential / SQL Editor sahaja |
| Gemini, DeepSeek | n8n credential |
| Webhook secret | n8n credential + API caller (bukan JS) |
| Publishable key | `config.js` (awam) |
| Kata laluan demo | fail di luar repo |
