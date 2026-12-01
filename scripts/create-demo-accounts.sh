#!/usr/bin/env bash
# ============================================================
# Cipta akaun demo Bloomify AI melalui Supabase Admin API.
# ------------------------------------------------------------
# Memerlukan SERVICE ROLE KEY. Jalankan SECARA TEMPATAN sahaja.
# Jangan sekali-kali letak kunci ini dalam frontend atau repo.
#
# Penggunaan:
#   export SUPABASE_URL="https://<projek>.supabase.co"
#   export SERVICE_ROLE_KEY="<service_role>"
#   export DEMO_CUSTOMER_PASSWORD="<kata laluan pelanggan>"
#   export DEMO_SELLER_PASSWORD="<kata laluan penjual>"
#   bash scripts/create-demo-accounts.sh --yes
#
# Tanpa --yes, skrip hanya memaparkan pelan.
# ============================================================
set -euo pipefail

CUSTOMER_EMAIL="${CUSTOMER_EMAIL:-customer.demo@example.com}"
SELLER_EMAIL="${SELLER_EMAIL:-seller.demo@example.com}"
CUSTOMER_NAME="${CUSTOMER_NAME:-Bloomify Demo Customer}"
SELLER_NAME="${SELLER_NAME:-Bloomify Demo Seller}"

APPROVED=0
[ "${1:-}" = "--yes" ] && APPROVED=1

echo "Pelan akaun demo"
echo "----------------"
echo "  Pelanggan : $CUSTOMER_EMAIL  ($CUSTOMER_NAME)"
echo "  Penjual   : $SELLER_EMAIL  ($SELLER_NAME)"
echo "  URL       : ${SUPABASE_URL:-TIADA}"
echo "  Kunci     : ${SERVICE_ROLE_KEY:+ditetapkan (${#SERVICE_ROLE_KEY} aksara)}${SERVICE_ROLE_KEY:-TIADA}"
echo "  Pw pelanggan ditetapkan: ${DEMO_CUSTOMER_PASSWORD:+ya}${DEMO_CUSTOMER_PASSWORD:-TIDAK}"
echo "  Pw penjual ditetapkan  : ${DEMO_SELLER_PASSWORD:+ya}${DEMO_SELLER_PASSWORD:-TIDAK}"
echo

if [ "$APPROVED" -ne 1 ]; then
  echo "TIDAK DIJALANKAN — tambah --yes selepas menyemak pelan di atas."
  exit 0
fi

for v in SUPABASE_URL SERVICE_ROLE_KEY DEMO_CUSTOMER_PASSWORD DEMO_SELLER_PASSWORD; do
  [ -n "${!v:-}" ] || { echo "RALAT: $v tidak ditetapkan."; exit 1; }
done

create_user() {
  local email="$1" name="$2" role="$3" password="$4"
  local body
  body=$(python - "$email" "$password" "$name" "$role" <<'PY'
import json, sys
email, password, name, role = sys.argv[1:5]
print(json.dumps({
    "email": email,
    "password": password,
    "email_confirm": True,
    "user_metadata": {"full_name": name},
    "app_metadata": {"role": role}
}))
PY
)

  local code resp
  resp=$(curl -sS -m 30 -w '\n%{http_code}' -X POST "$SUPABASE_URL/auth/v1/admin/users" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "$body")
  code=$(printf '%s' "$resp" | tail -n1)
  resp=$(printf '%s' "$resp" | sed '$d')

  if [ "$code" = "200" ] || [ "$code" = "201" ]; then
    printf '  DICIPTA   %-30s role=%s\n' "$email" "$role"
    printf '%s' "$resp" | python -c "import sys,json;d=json.load(sys.stdin);print('            id:',d.get('id'),'| email_confirmed_at:',d.get('email_confirmed_at'))" 2>/dev/null || true
  else
    printf '  GAGAL     %-30s HTTP %s\n' "$email" "$code"
    printf '            %s\n' "$(printf '%s' "$resp" | head -c 200)"
  fi
}

echo "Mencipta akaun…"
create_user "$CUSTOMER_EMAIL" "$CUSTOMER_NAME" "customer" "$DEMO_CUSTOMER_PASSWORD"
create_user "$SELLER_EMAIL"   "$SELLER_NAME"   "seller"   "$DEMO_SELLER_PASSWORD"

echo
echo "Mengesahkan log masuk (sebenar, kata laluan sebenar)…"
verify() {
  local email="$1" password="$2" label="$3"
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -m 30 \
    -X POST "$SUPABASE_URL/auth/v1/token?grant_type=password" \
    -H "apikey: $SERVICE_ROLE_KEY" -H "Content-Type: application/json" \
    -d "$(python - "$email" "$password" <<'PY'
import json, sys
print(json.dumps({"email": sys.argv[1], "password": sys.argv[2]}))
PY
)")
  if [ "$code" = "200" ]; then printf '  LOG MASUK OK   %-10s %s\n' "$label" "$email"
  else printf '  LOG MASUK GAGAL %-9s %s (HTTP %s)\n' "$label" "$email" "$code"; fi
}

verify "$CUSTOMER_EMAIL" "$DEMO_CUSTOMER_PASSWORD" "pelanggan"
verify "$SELLER_EMAIL"   "$DEMO_SELLER_PASSWORD"   "penjual"

cat <<'EOF'

Selesai. Langkah seterusnya (manual):
  1. Sahkan profil: select id, full_name from public.profiles;
  2. Penjual mesti daftar TOTP: buka /seller/login.html → medan kod MFA muncul.
  3. Padam pemboleh ubah persekitaran: unset SERVICE_ROLE_KEY DEMO_CUSTOMER_PASSWORD DEMO_SELLER_PASSWORD
EOF
