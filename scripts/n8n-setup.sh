#!/usr/bin/env bash
# ============================================================
# Bloomify AI — setup n8n melalui Public REST API
# ------------------------------------------------------------
# Pembalut nipis untuk scripts/n8n_apply.py (satu pelaksanaan sahaja).
# Versi lama skrip ini menghantar header "X-N8N-API-KEY: ***" yang
# dikodkan keras (mustahil berjaya) dan mencetak kunci ke stdout.
# Kedua-duanya dibuang.
#
# Kunci dibaca daripada persekitaran; JANGAN tampal dalam fail atau sembang.
#
#   export N8N_BASE_URL="https://n8n.demoappchat.com"
#   export N8N_API_KEY="..."
#   bash scripts/n8n-setup.sh                       # pratonton (lalai)
#   bash scripts/n8n-setup.sh --apply               # import sebenar
#   bash scripts/n8n-setup.sh --apply --folder-id poXAWVawHdQqPtK3
# ============================================================
set -euo pipefail

# pwd -W memberi laluan Windows; python.exe (program natif) tidak faham /c/...
ROOT="$(cd "$(dirname "$0")/.." && { pwd -W 2>/dev/null || pwd; })"

if [ -z "${N8N_BASE_URL:-}" ] || [ -z "${N8N_API_KEY:-}" ]; then
  echo "RALAT: N8N_BASE_URL dan N8N_API_KEY mesti ditetapkan."
  echo "       export N8N_API_KEY=\"...\"   (nilai tidak akan dicetak)"
  exit 2
fi

exec python "$ROOT/scripts/n8n_apply.py" "$@"
