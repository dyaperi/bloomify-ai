# Data Table n8n — Senarai Cipta (Bloomify AI)

**17 jadual · 100 lajur.** Dijana daripada `n8n/data-tables/schema.json`.

> Buat dalam susunan ini. Enam yang pertama **mesti** wujud sebelum `set-ids.py`
> boleh mengisi placeholder.

---

## Bahagian A — Perlu ID (6)

Cipta dahulu, kemudian jalankan `python n8n/tools/set-ids.py --check`.

### 1. `Bloomify_flowers`

- **Placeholder:** `BLOOMIFY_TABLE_FLOWERS`
- **Digunakan oleh:** WF02, WF03, WF06
- **Lajur (7):**

| Lajur | Jenis |
|---|---|
| `flower_id` | string |
| `name` | string |
| `colour` | string |
| `unit_price_sen` | number |
| `image_path` | string |
| `availability` | boolean |
| `description` | string |

### 2. `Bloomify_orders`

- **Placeholder:** `BLOOMIFY_TABLE_ORDERS`
- **Digunakan oleh:** WF08, WF09, WF15, WF16, WF19
- **Lajur (8):**

| Lajur | Jenis |
|---|---|
| `order_id` | string |
| `customer_id` | string |
| `design_id` | string |
| `customer_name` | string |
| `contact` | string |
| `order_status` | string |
| `request_id` | string |
| `whatsapp_consent` | boolean |

### 3. `Bloomify_quotations`

- **Placeholder:** `BLOOMIFY_TABLE_QUOTATIONS`
- **Digunakan oleh:** WF10, WF11
- **Lajur (8):**

| Lajur | Jenis |
|---|---|
| `quotation_id` | string |
| `order_id` | string |
| `version` | number |
| `estimated_price_sen` | number |
| `final_price_sen` | number |
| `delivery_fee_sen` | number |
| `reason` | string |
| `approval_status` | string |

### 4. `Bloomify_payments`

- **Placeholder:** `BLOOMIFY_TABLE_PAYMENTS`
- **Digunakan oleh:** WF13
- **Lajur (8):**

| Lajur | Jenis |
|---|---|
| `payment_id` | string |
| `order_id` | string |
| `quotation_id` | string |
| `amount_sen` | number |
| `reference_no` | string |
| `payment_status` | string |
| `verified_by` | string |
| `verified_at` | string |

### 5. `Bloomify_receipts`

- **Placeholder:** `BLOOMIFY_TABLE_RECEIPTS`
- **Digunakan oleh:** WF12
- **Lajur (5):**

| Lajur | Jenis |
|---|---|
| `receipt_id` | string |
| `payment_id` | string |
| `file_path` | string |
| `extracted_json` | string |
| `validation_status` | string |

### 6. `Bloomify_notifications`

- **Placeholder:** `BLOOMIFY_TABLE_NOTIFICATIONS`
- **Digunakan oleh:** WF17
- **Lajur (8):**

| Lajur | Jenis |
|---|---|
| `notification_id` | string |
| `recipient_id` | string |
| `order_id` | string |
| `event` | string |
| `channel` | string |
| `message` | string |
| `status` | string |
| `provider_message_id` | string |

---

## Bahagian B — Sokongan (11)

Tidak dirujuk oleh nod Data Table sekarang. Cipta mengikut skema supaya workflow
yang akan ditambah kemudian boleh terus digunakan.

### 7. `Bloomify_materials`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (6):**

| Lajur | Jenis |
|---|---|
| `material_id` | string |
| `name` | string |
| `type` | string |
| `price_sen` | number |
| `availability` | boolean |
| `image_path` | string |

### 8. `Bloomify_guest_sessions`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (4):**

| Lajur | Jenis |
|---|---|
| `session_id` | string |
| `auth_user_id` | string |
| `expires_at` | string |
| `generation_count` | number |

### 9. `Bloomify_designs`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (6):**

| Lajur | Jenis |
|---|---|
| `design_id` | string |
| `owner_id` | string |
| `specification_json` | string |
| `image_path` | string |
| `estimated_price_sen` | number |
| `status` | string |

### 10. `Bloomify_design_revisions`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (5):**

| Lajur | Jenis |
|---|---|
| `revision_id` | string |
| `design_id` | string |
| `instruction` | string |
| `image_path` | string |
| `revision_no` | number |

### 11. `Bloomify_saved_designs`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (3):**

| Lajur | Jenis |
|---|---|
| `saved_id` | string |
| `user_id` | string |
| `design_id` | string |

### 12. `Bloomify_order_items`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (6):**

| Lajur | Jenis |
|---|---|
| `item_id` | string |
| `order_id` | string |
| `catalogue_id` | string |
| `item_type` | string |
| `quantity` | number |
| `unit_price_sen` | number |

### 13. `Bloomify_deliveries`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (8):**

| Lajur | Jenis |
|---|---|
| `delivery_id` | string |
| `order_id` | string |
| `method` | string |
| `recipient_name` | string |
| `recipient_contact` | string |
| `address` | string |
| `slot_id` | string |
| `status` | string |

### 14. `Bloomify_time_slots`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (4):**

| Lajur | Jenis |
|---|---|
| `slot_id` | string |
| `date` | string |
| `time` | string |
| `capacity` | number |

### 15. `Bloomify_order_status_history`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (5):**

| Lajur | Jenis |
|---|---|
| `history_id` | string |
| `order_id` | string |
| `status` | string |
| `actor_id` | string |
| `updated_at` | string |

### 16. `Bloomify_business_settings`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (3):**

| Lajur | Jenis |
|---|---|
| `setting_id` | string |
| `setting_name` | string |
| `setting_value` | string |

### 17. `Bloomify_design_jobs`

- **Placeholder:** `—`
- **Digunakan oleh:** —
- **Lajur (6):**

| Lajur | Jenis |
|---|---|
| `job_id` | string |
| `owner_id` | string |
| `status` | string |
| `request_id` | string |
| `result_design_id` | string |
| `error_code` | string |

---

## Jurang integrasi yang ditemui

11 jadual tiada penulis dalam workflow semasa:

| Jadual | Penulis yang sepatutnya | Nota |
|---|---|---|
| `Bloomify_designs` | WF04 (selepas Gemini) | Reka bentuk tidak disimpan |
| `Bloomify_design_jobs` | WF04 / WF05 | Tiada jejak kerja AI |
| `Bloomify_design_revisions` | WF05 | Revisi tidak direkod |
| `Bloomify_saved_designs` | WF04 (aksi simpan) | Tiada simpanan |
| `Bloomify_order_items` | WF08 | Pesanan tanpa baris item |
| `Bloomify_order_status_history` | WF15 | Tiada sejarah status |
| `Bloomify_deliveries` | WF15 | Penghantaran tidak direkod |
| `Bloomify_time_slots` | WF16 | Slot masa tidak disemak |
| `Bloomify_materials` | WF06 | Anggaran harga tanpa bahan |
| `Bloomify_business_settings` | WF19 | Tetapan tidak dibaca |
| `Bloomify_guest_sessions` | (baharu) | Kuota tetamu (§1.4 laporan keselamatan) |

**Kesan:** WF02/03/06/08/09/10/11/12/13/15/16/17/19 berfungsi, tetapi
WF04/WF05 menyimpan imej ke Storage tanpa rekod, dan `Bloomify_orders` tidak
mempunyai baris item. Pesanan masih boleh dibuat; butiran item hilang.

**Pilihan:** (a) tambah nod Data Table pada workflow berkenaan sebelum import,
(b) import dahulu, uji, kemudian tambah. Tanpa MCP saya tidak boleh mengesahkan
ekspresi nod, jadi saya tidak menambahnya secara buta.
