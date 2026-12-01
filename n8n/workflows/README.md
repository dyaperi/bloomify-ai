# n8n Workflows — Bloomify AI

**Status keseluruhan: UNTESTED.** Kesemua 16 fail dijana secara tempatan dan
**belum** diimport ke instans n8n. Tiada satu pun telah dijalankan atau diuji.

## Sebab dijana secara tempatan

Percubaan sambungan MCP ke `https://n8n.demoappchat.com/mcp-server/http` gagal dengan
HTTP 429 (rate limit) dan tool registry tidak memuatkan tool n8n. Mengikut arahan projek,
retry MCP dihentikan dan workflow dijana sebagai fail import.

## Kandungan

| Fail | Laluan webhook | Akses | Data Table | Status |
|---|---|---|---|---|
| `WF01-authentication-validation.json` | `Sub-workflow` | internal | — | UNTESTED — belum diimport |
| `WF02-catalogue-retrieval.json` | `GET /bloomify/catalogue` | awam | FLOWERS | UNTESTED — belum diimport |
| `WF03-catalogue-management.json` | `POST /bloomify/seller/catalogue` | seller | FLOWERS | UNTESTED — belum diimport |
| `WF04-ai-bouquet-generation.json` | `POST /bloomify/design/generate` | customer | — | UNTESTED — belum diimport |
| `WF05-ai-bouquet-refinement.json` | `POST /bloomify/design/refine` | customer | — | UNTESTED — belum diimport |
| `WF06-price-estimation.json` | `POST /bloomify/price/estimate` | awam | FLOWERS | UNTESTED — belum diimport |
| `WF08-order-creation.json` | `POST /bloomify/orders/create` | customer | ORDERS | UNTESTED — belum diimport |
| `WF09-order-retrieval.json` | `GET /bloomify/orders/history` | customer | ORDERS | UNTESTED — belum diimport |
| `WF10-quotation-management.json` | `POST /bloomify/seller/quotation` | seller | QUOTATIONS | UNTESTED — belum diimport |
| `WF11-quotation-response.json` | `POST /bloomify/quotation/respond` | customer | QUOTATIONS | UNTESTED — belum diimport |
| `WF12-receipt-analysis.json` | `POST /bloomify/payment/upload` | customer | RECEIPTS | UNTESTED — belum diimport |
| `WF13-payment-verification.json` | `POST /bloomify/seller/payment/verify` | seller | PAYMENTS | UNTESTED — belum diimport |
| `WF15-order-status-update.json` | `POST /bloomify/seller/order/update` | seller | ORDERS | UNTESTED — belum diimport |
| `WF16-order-tracking.json` | `GET /bloomify/orders/track` | customer | ORDERS | UNTESTED — belum diimport |
| `WF17-notification-management.json` | `GET /bloomify/notifications` | customer | NOTIFICATIONS | UNTESTED — belum diimport |
| `WF19-seller-dashboard.json` | `GET /bloomify/seller/dashboard` | seller | ORDERS | UNTESTED — belum diimport |

## Perkara yang MESTI dibuat sebelum import

1. **Cipta Data Table** daripada `../data-tables/schema.json` (17 jadual, prefix `Bloomify_`).
2. **Ganti placeholder ID jadual** dalam setiap fail:
   `BLOOMIFY_TABLE_FLOWERS` → ID sebenar Data Table `Bloomify_flowers`, dan seterusnya.
3. **Ganti rujukan sub-workflow**: `BLOOMIFY_WF01_ID` → ID sebenar WF01 selepas ia diimport.
4. **Cipta credential**:
   - `Bloomify Webhook Secret` — HTTP Header Auth (`X-Bloomify-Token: <rahsia>`)
   - `DeepSeek account 12` — sudah wujud dalam instans
   - `Gemini — Bloomify AI` — perlu disahkan wujud
   - `Supabase — Bloomify AI` — perlu disahkan wujud
5. **Tetapkan environment variable** pada instans: `SUPABASE_URL`.

## Amaran keselamatan yang dibina dalam reka bentuk

- Setiap workflow (kecuali WF01/WF02/WF06) memanggil **WF01** dahulu dan menolak dengan 401
  jika token/peranan gagal.
- Semua workflow menggunakan webhook `headerAuth` — bukan `none`.
- WF12 (resit) sentiasa memulangkan `payment_confirmed: false`.
- WF13 (pengesahan bayaran) hanya boleh dipanggil oleh peranan seller dan memerlukan catatan.
- WF15 menyemak jadual peralihan status yang sah.
- Tiada harga diterima daripada klien — WF06 membaca harga daripada Data Table.

## Tidak dibina (masih dalam pelan)

WF07 (reka tersimpan), WF14 (slot penghantaran), WF18 (WhatsApp), WF20 (profil),
WF21 (peringatan berjadual), WF22 (error handling), WF23 (tetapan perniagaan).
