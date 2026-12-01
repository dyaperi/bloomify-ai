#!/usr/bin/env bash
# Ujian runtime TIDAK BERBAYAR untuk Bloomify AI.
# Memerlukan: workflow aktif + credential dipilih.
#
#   export N8N_BASE_URL="https://n8n.demoappchat.com"
#   export BLOOMIFY_WEBHOOK_SECRET="..."     # token header webhook
#   export TOKEN_A="<access_token pelanggan>"
#   export TOKEN_B="<access_token penjual/pelanggan lain>"
#   bash scripts/runtime-tests.sh
set -uo pipefail
W="${N8N_BASE_URL%/}/webhook"
H="X-Bloomify-Token: ${BLOOMIFY_WEBHOOK_SECRET:?perlu BLOOMIFY_WEBHOOK_SECRET}"
pass=0; fail=0
chk() { if [ "$2" = "$3" ]; then printf "  PASS  %-42s %s\n" "$1" "$2"; pass=$((pass+1));
        else printf "  GAGAL %-42s dapat %s, jangka %s\n" "$1" "$2" "$3"; fail=$((fail+1)); fi; }
code() { curl -s -o /tmp/rt.json -w "%{http_code}" -m 40 "$@"; }

echo "T1 — katalog (awam, tiada AI)"
c=$(code "$W/bloomify/catalogue" -H "$H")
chk "GET /bloomify/catalogue" "$c" "200"
python - <<'PY' 2>/dev/null || true
import json
d=json.load(open('/tmp/rt.json'))
items=d.get('data') or d.get('items') or []
print(f"        baris katalog: {len(items)}")
PY

echo "T2 — auth: tiada token"
c=$(code -X POST "$W/bloomify/orders/create" -H "$H" -H "Content-Type: application/json" -d '{"request_id":"rt-1"}')
chk "POST orders/create tanpa token" "$c" "401"

echo "T3 — auth: token palsu"
c=$(code -X POST "$W/bloomify/orders/create" -H "$H" -H "Content-Type: application/json" \
   -d '{"request_id":"rt-2","access_token":"palsu.palsu.palsu"}')
chk "POST orders/create token palsu" "$c" "401"

echo "T4 — pemilikan: A baca sejarah sendiri"
if [ -n "${TOKEN_A:-}" ]; then
  c=$(code "$W/bloomify/orders/history?access_token=$TOKEN_A" -H "$H")
  chk "GET orders/history (A)" "$c" "200"
else
  echo "  SKIP  TOKEN_A tidak ditetapkan"
fi

echo "T5 — persistensi: cipta pesanan kemudian baca semula"
if [ -n "${TOKEN_A:-}" ]; then
  RID="rt-$(date +%s)"
  body=$(python - "$TOKEN_A" "$RID" <<'PY'
import json,sys
print(json.dumps({"request_id":sys.argv[2],"design_id":"dsg-rt-1",
 "customer_name":"Ujian Runtime","contact":"0120000000",
 "whatsapp_consent":True,"access_token":sys.argv[1]}))
PY
)
  c=$(code -X POST "$W/bloomify/orders/create" -H "$H" -H "Content-Type: application/json" -d "$body")
  chk "POST orders/create (A)" "$c" "200"
  c2=$(code "$W/bloomify/orders/track?access_token=$TOKEN_A&order_id=$(python - <<'PY'
import json;print(json.load(open('/tmp/rt.json')).get('data',{}).get('order_id',''))
PY
)" -H "$H")
  chk "GET orders/track pesanan sendiri" "$c2" "200"
else
  echo "  SKIP  TOKEN_A tidak ditetapkan"
fi

echo
echo "Lulus: $pass | Gagal: $fail"
[ "$fail" -eq 0 ] || exit 1
