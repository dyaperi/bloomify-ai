# Data Table n8n — Senarai Cipta (v2)

**17 jadual · 100 lajur.** Dijana daripada `schema.json`.

> **11 placeholder** perlu diisi. Cipta Bahagian A dahulu.

---

## Bahagian A — dirujuk oleh workflow (11)

### 1. `Bloomify_flowers`

- **Placeholder:** `BLOOMIFY_TABLE_FLOWERS`
- **Workflow:** WF02, WF03, WF06
- **Lajur (7):** `flower_id`:string, `name`:string, `colour`:string, `unit_price_sen`:number, `image_path`:string, `availability`:boolean, `description`:string

### 2. `Bloomify_designs`

- **Placeholder:** `BLOOMIFY_TABLE_DESIGNS`
- **Workflow:** WF04
- **Lajur (6):** `design_id`:string, `owner_id`:string, `specification_json`:string, `image_path`:string, `estimated_price_sen`:number, `status`:string

### 3. `Bloomify_design_revisions`

- **Placeholder:** `BLOOMIFY_TABLE_DESIGN_REVISIONS`
- **Workflow:** WF05
- **Lajur (5):** `revision_id`:string, `design_id`:string, `instruction`:string, `image_path`:string, `revision_no`:number

### 4. `Bloomify_orders`

- **Placeholder:** `BLOOMIFY_TABLE_ORDERS`
- **Workflow:** WF08, WF09, WF15, WF16, WF19
- **Lajur (8):** `order_id`:string, `customer_id`:string, `design_id`:string, `customer_name`:string, `contact`:string, `order_status`:string, `request_id`:string, `whatsapp_consent`:boolean

### 5. `Bloomify_order_items`

- **Placeholder:** `BLOOMIFY_TABLE_ORDER_ITEMS`
- **Workflow:** WF08
- **Lajur (6):** `item_id`:string, `order_id`:string, `catalogue_id`:string, `item_type`:string, `quantity`:number, `unit_price_sen`:number

### 6. `Bloomify_quotations`

- **Placeholder:** `BLOOMIFY_TABLE_QUOTATIONS`
- **Workflow:** WF10, WF11
- **Lajur (8):** `quotation_id`:string, `order_id`:string, `version`:number, `estimated_price_sen`:number, `final_price_sen`:number, `delivery_fee_sen`:number, `reason`:string, `approval_status`:string

### 7. `Bloomify_payments`

- **Placeholder:** `BLOOMIFY_TABLE_PAYMENTS`
- **Workflow:** WF13
- **Lajur (8):** `payment_id`:string, `order_id`:string, `quotation_id`:string, `amount_sen`:number, `reference_no`:string, `payment_status`:string, `verified_by`:string, `verified_at`:string

### 8. `Bloomify_receipts`

- **Placeholder:** `BLOOMIFY_TABLE_RECEIPTS`
- **Workflow:** WF12
- **Lajur (5):** `receipt_id`:string, `payment_id`:string, `file_path`:string, `extracted_json`:string, `validation_status`:string

### 9. `Bloomify_notifications`

- **Placeholder:** `BLOOMIFY_TABLE_NOTIFICATIONS`
- **Workflow:** WF17
- **Lajur (8):** `notification_id`:string, `recipient_id`:string, `order_id`:string, `event`:string, `channel`:string, `message`:string, `status`:string, `provider_message_id`:string

### 10. `Bloomify_order_status_history`

- **Placeholder:** `BLOOMIFY_TABLE_STATUS_HISTORY`
- **Workflow:** WF15
- **Lajur (5):** `history_id`:string, `order_id`:string, `status`:string, `actor_id`:string, `updated_at`:string

### 11. `Bloomify_design_jobs`

- **Placeholder:** `BLOOMIFY_TABLE_DESIGN_JOBS`
- **Workflow:** WF04
- **Lajur (6):** `job_id`:string, `owner_id`:string, `status`:string, `request_id`:string, `result_design_id`:string, `error_code`:string

---

## Bahagian B — konfigurasi / sokongan (6)

Cipta mengikut skema; tiada nod menulis padanya lagi.

### 12. `Bloomify_materials`

- **Lajur (6):** `material_id`:string, `name`:string, `type`:string, `price_sen`:number, `availability`:boolean, `image_path`:string

### 13. `Bloomify_guest_sessions`

- **Lajur (4):** `session_id`:string, `auth_user_id`:string, `expires_at`:string, `generation_count`:number

### 14. `Bloomify_saved_designs`

- **Lajur (3):** `saved_id`:string, `user_id`:string, `design_id`:string

### 15. `Bloomify_deliveries`

- **Lajur (8):** `delivery_id`:string, `order_id`:string, `method`:string, `recipient_name`:string, `recipient_contact`:string, `address`:string, `slot_id`:string, `status`:string

### 16. `Bloomify_time_slots`

- **Lajur (4):** `slot_id`:string, `date`:string, `time`:string, `capacity`:number

### 17. `Bloomify_business_settings`

- **Lajur (3):** `setting_id`:string, `setting_name`:string, `setting_value`:string

---

## Jadual tanpa penulis

`Bloomify_materials`, `Bloomify_guest_sessions`, `Bloomify_saved_designs`, `Bloomify_deliveries`, `Bloomify_time_slots`, `Bloomify_business_settings`

Ini konfigurasi/pengurusan penjual (materials, time_slots, business_settings, deliveries)
atau untuk kerja masa depan (saved_designs, guest_sessions). Tiada nod menulis — tidak
menyebabkan ralat, tetapi ciri berkaitan belum berfungsi.
