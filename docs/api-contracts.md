# Kontrak API — Frontend ↔ n8n

**15 webhook aktif** · 4 endpoint dalam `api.js` belum ada workflow.

Semua webhook memerlukan header `X-Bloomify-Token` (credential `Bloomify Webhook Secret`).
Token pengguna dihantar sebagai `access_token` dalam body/query, bukan dalam header webhook.

| WF | Kaedah | Laluan | Peranan | Fungsi |
|---|---|---|---|---|
| WF02 | GET | `/bloomify/catalogue` | public | Senarai bunga |
| WF06 | POST | `/bloomify/price/estimate` | public | Anggaran harga (harga server-side) |
| WF03 | POST | `/bloomify/seller/catalogue` | seller + aal2 | Kemas kini katalog |
| WF04 | POST | `/bloomify/design/generate` | customer | Jana imej (berbayar) |
| WF05 | POST | `/bloomify/design/refine` | customer | Halus imej (berbayar) |
| WF08 | POST | `/bloomify/orders/create` | customer | Cipta pesanan (idempotent) |
| WF09 | GET | `/bloomify/orders/history` | customer | Sejarah pesanan sendiri |
| WF16 | GET | `/bloomify/orders/track` | customer | Jejak pesanan sendiri |
| WF10 | POST | `/bloomify/seller/quotation` | seller + aal2 | Cipta sebut harga |
| WF11 | POST | `/bloomify/quotation/respond` | customer | Terima/tolak sebut harga |
| WF12 | POST | `/bloomify/payment/upload` | customer | Muat naik resit |
| WF13 | POST | `/bloomify/seller/payment/verify` | seller + aal2 | Pengesahan bayaran manual |
| WF15 | POST | `/bloomify/seller/order/update` | seller + aal2 | Kemas kini status |
| WF17 | GET | `/bloomify/notifications` | customer | Notifikasi |
| WF19 | GET | `/bloomify/seller/dashboard` | seller + aal2 | Ringkasan dashboard |

## Endpoint belum dibina (`live: false` dalam api.js)

| Endpoint | Sebab |
|---|---|
| `/design/jobs` | WF07 belum dibina |
| `/design/save` | WF14 belum dibina |
| `/design/list` | WF18 belum dibina |
| `/delivery/slots` | WF14 belum dibina |
| `/profile` | Guna Supabase terus (`auth.getProfile`) |

`api.js` memulangkan `NOT_IMPLEMENTED` untuk ini — bukan 404 rangkaian.

## Panggilan yang tidak boleh diuji sehingga import

Semua 15 endpoint: webhook belum aktif. Yang **boleh** diuji sekarang (Supabase):
daftar, log masuk, sesi, profil, RLS, storan, signed URL.

## Bayaran berbayar

`/design/generate` dan `/design/refine` memanggil Gemini (**$0.039/imej**).
Jangan aktifkan sehingga kelulusan kos.
