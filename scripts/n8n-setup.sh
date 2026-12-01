#!/usr/bin/env bash
# ============================================================
# Bloomify AI — setup n8n melalui Public REST API
# ------------------------------------------------------------
# Memerlukan API key n8n (Settings → n8n API → Create).
# Skrip ini TIDAK menyentuh workflow folder "Bahagian II".
#
#   export N8N_BASE_URL="https://n8n.demoappchat.com"
#   export N8N_API_KEY="..."
#   bash scripts/n8n-setup.sh --dry-run    # (lalai) pratonton
#   bash scripts/n8n-setup.sh --apply      # import sebenar
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WF_DIR="$ROOT/n8n/workflows"
IDS="$ROOT/n8n/ids.json"
APPLY=0
[ "${1:-}" = "--apply" ] && APPLY=1

echo "Bloomify AI — setup n8n"
echo "  URL  : ${N8N_BASE_URL:-TIADA}"
echo "  Kunci: ${N8N_API_KEY:+ditetapkan (${#N8N_API_KEY} aksara)}${N8N_API_KEY:-TIADA}"
echo "  Mod  : $([ $APPLY -eq 1 ] && echo APPLY || echo DRY-RUN)"
echo

if [ $APPLY -eq 0 ]; then
  echo "Workflow akan diimport (16):"
  for f in "$WF_DIR"/*.json; do echo "  $(basename "$f")"; done
  echo
  echo "Placeholder yang perlu diselesaikan:"
  python "$ROOT/n8n/tools/set-ids.py" --check || true
  echo
  echo "TIDAK DIJALANKAN. Tambah --apply dengan N8N_API_KEY ditetapkan."
  exit 0
fi

[ -n "${N8N_BASE_URL:-}" ] && [ -n "${N8N_API_KEY:-}" ] || {
  echo "RALAT: N8N_BASE_URL dan N8N_API_KEY diperlukan."; exit 1; }

api() {  # api METHOD PATH [BODY]
  local m="$1" p="$2" body="${3:-}"
  if [ -n "$body" ]; then
    curl -sS -m 45 -X "$m" "$N8N_BASE_URL$p" \
      -H "X-N8N-API-KEY: $N8N_API_KEY" -H "Content-Type: application/json" \
      -d "$body" -w '\n%{http_code}'
  else
    curl -sS -m 45 -X "$m" "$N8N_BASE_URL$p" \
      -H "X-N8N-API-KEY: $N8N_API_KEY" -w '\n%{http_code}'
  fi
}

echo "1) Semak akses API…"
resp=$(api GET /api/v1/workflows); code=$(printf '%s' "$resp" | tail -n1)
[ "$code" = "200" ] || { echo "   GAGAL (HTTP $code). Semak kunci."; exit 1; }
echo "   OK — $(printf '%s' "$resp" | sed '$d' | python -c "import sys,json;d=json.load(sys.stdin);print(len(d.get('data',[])),'workflow sedia ada')")"

echo "2) Import WF01 (perlu ID untuk 12 workflow lain)…"
wf01="$WF_DIR/WF01-authentication-validation.json"
body=$(python - "$wf01" <<'PY'
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8"))
out = {"name": d.get("name", "WF01"), "nodes": d["nodes"], "connections": d["connections"],
       "settings": d.get("settings", {"executionOrder": "v1"})}
print(json.dumps(out))
PY
)
resp=$(api POST /api/v1/workflows "$body"); code=$(printf '%s' "$resp" | tail -n1)
WF01_ID=$(printf '%s' "$resp" | sed '$d' | python -c "import sys,json;print(json.load(sys.stdin).get('id',''))" 2>/dev/null || true)
if [ "$code" != "200" ] && [ "$code" != "201" ]; then
  echo "   GAGAL (HTTP $code): $(printf '%s' "$resp" | sed '$d' | head -c 200)"
  WF01_ID=""
else
  echo "   WF01 ID: $WF01_ID"
fi

echo "3) Data Table…"
resp=$(api GET /api/v1/data-tables); code=$(printf '%s' "$resp" | tail -n1)
if [ "$code" = "200" ]; then
  echo "   API Data Table tersedia — cipta 17 jadual daripada schema.json"
  python "$ROOT/n8n/tools/create-data-tables.py" --apply || \
    echo "   (gagal — cipta manual mengikut n8n/DATA-TABLES.md)"
else
  echo "   API Data Table tidak tersedia (HTTP $code) — cipta manual: n8n/DATA-TABLES.md"
fi

echo "4) Selesaikan placeholder…"
python - "$IDS" "$WF01_ID" <<'PY'
import json, os, sys
path, wf01 = sys.argv[1], sys.argv[2]
ids = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
if wf01:
    ids["BLOOMIFY_WF01_ID"] = wf01
json.dump(ids, open(path, "w", encoding="utf-8"), indent=2)
print(f"   ids.json: {len(ids)} kunci")
PY
python "$ROOT/n8n/tools/set-ids.py" --map "$IDS" || true

echo "5) Import 15 workflow selebihnya…"
ok=0; fail=0
for f in "$WF_DIR"/*.json; do
  base=$(basename "$f")
  [ "$base" = "WF01-authentication-validation.json" ] && continue
  body=$(python - "$f" <<'PY'
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8"))
print(json.dumps({"name": d.get("name", "WF"), "nodes": d["nodes"],
                  "connections": d["connections"],
                  "settings": d.get("settings", {"executionOrder": "v1"})}))
PY
)
  resp=$(api POST /api/v1/workflows "$body"); code=$(printf '%s' "$resp" | tail -n1)
  if [ "$code" = "200" ] || [ "$code" = "201" ]; then
    id=$(printf '%s' "$resp" | sed '$d' | python -c "import sys,json;print(json.load(sys.stdin).get('id',''))" 2>/dev/null || true)
    printf "   OK    %-44s %s\n" "$base" "$id"; ok=$((ok+1))
  else
    printf "   GAGAL %-44s HTTP %s\n" "$base" "$code"; fail=$((fail+1))
  fi
done

echo
echo "Selesai: $ok berjaya, $fail gagal."
echo "Langkah manual yang tinggal: sahkan credential pada setiap nod (n8n tidak"
echo "memadankan credential mengikut nama semasa import)."
