# Pelan Ujian Gemini — kelulusan kos diperlukan

**Status:** SIAP, **BELUM DIJALANKAN**. Tiada permintaan berbayar dihantar.

---

## 1. Tujuan

Mengesahkan empat perkara sebelum membina integrasi AI sebenar:

1. Kunci Gemini dalam n8n benar-benar sah
2. `gemini-2.5-flash-image` tersedia pada projek tersebut
3. Kualiti visual bouquet menepati piawaian Bloomify
4. Kos sebenar sepadan dengan harga rasmi

---

## 2. Kos

| Item | Kadar rasmi (Google, 1 Dis 2026) |
|---|---|
| `gemini-2.5-flash-image` keluaran imej | **$0.039 / imej** (1024×1024) |
| Input teks/imej | $0.30 / 1 juta token |

| Senario | Bil. imej | Kos |
|---|---|---|
| Ujian asap (skrip ini) | 1 | **$0.039** (~RM 0.16) |
| Ujian + 2 penghalusan | 3 | $0.117 (~RM 0.49) |
| Satu sesi pelanggan penuh | 4 | $0.156 (~RM 0.65) |

Kadar tukaran diandaikan 4.15 MYR/USD; sahkan dengan penyata bil anda.

---

## 3. Cara menjalankan (selepas kelulusan)

```bash
# 1. Dapatkan kunci daripada n8n: Credentials → Gemini → API key
export GEMINI_API_KEY="..."     # jangan simpan dalam repo

# 2. Pratonton tanpa kos
bash scripts/gemini-smoke.sh

# 3. Jalankan selepas saya luluskan kos
bash scripts/gemini-smoke.sh --yes
```

Skrip menolak untuk berjalan tanpa `--yes`, dan tidak menyimpan kunci ke mana-mana
fail.

---

## 4. Kriteria penerimaan

| # | Kriteria | Lulus jika |
|---|---|---|
| G-01 | Kunci sah | HTTP 200, tiada `error` |
| G-02 | Imej dijana | `inlineData` hadir, saiz > 100 KB |
| G-03 | Format betul | MIME `image/png` atau `image/jpeg` |
| G-04 | Kualiti visual | Bouquet jelas, tiada teks/watermark, padan dengan palet Bloomify |
| G-05 | Kos | `usageMetadata` sepadan ~1290 token keluaran |

---

## 5. Keputusan yang diperlukan daripada pemilik

- [ ] **Luluskan kos $0.039** untuk ujian asap (1 imej)
- [ ] **Luluskan sehingga $0.12** untuk ujian + 2 penghalusan

Tanpa tanda di atas, tiada permintaan dihantar.

---

## 6. Nota keselamatan

- Kunci **tidak** dimasukkan ke dalam repo, `config.js` atau frontend
- Ujian dijalankan dari terminal tempatan, bukan melalui pelayar
- Untuk produksi, panggilan Gemini berlaku dalam n8n (WF04/WF05), bukan dari klien
- Bajet: tetapkan had pada Google Cloud Console sebelum produksi
