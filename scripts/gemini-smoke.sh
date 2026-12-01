#!/usr/bin/env bash
# Ujian asap Gemini — 1 imej. BERBAYAR ($0.039 untuk gemini-2.5-flash-image).
# Memerlukan --yes. Tanpa --yes, skrip hanya mencetak pelan dan keluar.
#
# Penggunaan:
#   export GEMINI_API_KEY="..."        # jangan simpan dalam fail repo
#   bash scripts/gemini-smoke.sh --yes
#
# Output: out/gemini-smoke-<masa>.png + ringkasan token/kos
set -euo pipefail

MODEL="${GEMINI_MODEL:-gemini-2.5-flash-image}"
OUT_DIR="out"
APPROVED=0
[ "${1:-}" = "--yes" ] && APPROVED=1

PROMPT='Editorial product photograph of a hand-tied bouquet: cream garden roses,
pale lavender lisianthus, sage eucalyptus, wrapped in ivory kraft paper with a
satin ribbon. Soft window light, cream backdrop, shallow depth of field,
luxury florist catalogue style, no text, no watermark.'

cat <<EOF
Pelan ujian Gemini
------------------
Model      : $MODEL
Permintaan : 1 (penjanaan imej)
Kos anggaran: \$0.039 (1 imej 1024x1024, keluaran)
Prompt     : ${PROMPT:0:60}...
Kunci      : ${GEMINI_API_KEY:+ditetapkan (${#GEMINI_API_KEY} aksara)}${GEMINI_API_KEY:-TIADA}

EOF

if [ "$APPROVED" -ne 1 ]; then
  echo "TIDAK DIJALANKAN — perlukan kelulusan kos."
  echo "Jalankan semula dengan: bash scripts/gemini-smoke.sh --yes"
  exit 0
fi

[ -n "${GEMINI_API_KEY:-}" ] || { echo "RALAT: GEMINI_API_KEY tidak ditetapkan."; exit 1; }
mkdir -p "$OUT_DIR"

BODY=$(python - "$PROMPT" <<'PY'
import json, sys
print(json.dumps({
    "contents": [{"parts": [{"text": sys.argv[1]}]}],
    "generationConfig": {"responseModalities": ["IMAGE"]}
}))
PY
)

RESP=$(curl -sS -m 90 \
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent" \
  -H "x-goog-api-key: ${GEMINI_API_KEY}" \
  -H "Content-Type: application/json" \
  -d "$BODY")

STAMP=$(date +%Y%m%d-%H%M%S)
echo "$RESP" | python - "$OUT_DIR/gemini-smoke-$STAMP.png" <<'PY'
import base64, json, sys
raw = sys.stdin.read()
out = sys.argv[1]
try:
    d = json.loads(raw)
except Exception:
    print("Respons bukan JSON:\n", raw[:600]); sys.exit(1)

if "error" in d:
    print("RALAT API:", d["error"].get("status"), "-", d["error"].get("message"))
    sys.exit(1)

cands = d.get("candidates") or []
parts = (cands[0].get("content", {}).get("parts") if cands else []) or []
img = next((p for p in parts if "inlineData" in p or "inline_data" in p), None)
if not img:
    print("Tiada imej dalam respons. Teks:", "".join(p.get("text","") for p in parts)[:400])
    sys.exit(1)

blob = img.get("inlineData") or img.get("inline_data")
data = base64.b64decode(blob["data"])
open(out, "wb").write(data)

u = d.get("usageMetadata", {})
print(f"Imej disimpan: {out} ({len(data)/1024:.0f} KB)")
print(f"MIME: {blob.get('mimeType') or blob.get('mime_type')}")
print(f"Token: prompt={u.get('promptTokenCount','?')} output={u.get('candidatesTokenCount','?')}")
PY

echo "Selesai."
