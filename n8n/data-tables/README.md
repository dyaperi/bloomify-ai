# Data Table — skema cadangan

`schema.json` mengandungi 17 jadual dengan lajur dan jenis.

| Jadual | Tujuan |
|---|---|
| `Bloomify_flowers` | Harga & ketersediaan bunga |
| `Bloomify_materials` | Pembalut, reben, kad |
| `Bloomify_guest_sessions` | Kuota & tamat tempoh tetamu |
| `Bloomify_designs` | Spesifikasi & imej reka bentuk |
| `Bloomify_design_revisions` | Sejarah penghalusan (had 3) |
| `Bloomify_saved_designs` | Reka tersimpan pengguna |
| `Bloomify_orders` | Pesanan + consent WhatsApp |
| `Bloomify_order_items` | Baris item pesanan |
| `Bloomify_quotations` | Versi sebut harga |
| `Bloomify_payments` | Rekod bayaran |
| `Bloomify_receipts` | Resit + hasil ekstrak AI |
| `Bloomify_deliveries` | Pickup / penghantaran |
| `Bloomify_time_slots` | Kapasiti slot |
| `Bloomify_notifications` | Notifikasi in-app & WhatsApp |
| `Bloomify_order_status_history` | Jejak audit status |
| `Bloomify_business_settings` | Tetapan kedai |
| `Bloomify_design_jobs` | Status kerja penjanaan |

## Batasan penting

Data Table n8n **bukan** pangkalan data transaksional penuh:

- Tiada jaminan atomicity untuk operasi serentak
- Tiada kunci asing
- Tiada transaksi

**Risiko:** tempahan slot serentak boleh melebihi kapasiti. Ujian TC17 dalam
`testing-plan.md` mesti dijalankan sebelum produksi. Jika kapasiti tidak dapat dijamin,
pilihan: serialise penulisan melalui satu workflow, atau cadang pangkalan data
transaksional (memerlukan kelulusan seni bina).
