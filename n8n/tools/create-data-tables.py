#!/usr/bin/env python3
"""Cipta Data Table n8n daripada n8n/data-tables/schema.json.

API Data Table n8n belum stabil merentas versi. Skrip ini cuba endpoint
/api/v1/data-tables dan melaporkan hasil sebenar — ia TIDAK menganggap
kejayaan. Jika endpoint tiada, gunakan n8n/DATA-TABLES.md secara manual.

    export N8N_BASE_URL=... N8N_API_KEY=...
    python n8n/tools/create-data-tables.py            # pratonton
    python n8n/tools/create-data-tables.py --apply
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = ROOT / "n8n" / "data-tables" / "schema.json"
IDS = ROOT / "n8n" / "ids.json"

PLACEHOLDER = {
    "Bloomify_flowers": "BLOOMIFY_TABLE_FLOWERS",
    "Bloomify_orders": "BLOOMIFY_TABLE_ORDERS",
    "Bloomify_quotations": "BLOOMIFY_TABLE_QUOTATIONS",
    "Bloomify_payments": "BLOOMIFY_TABLE_PAYMENTS",
    "Bloomify_receipts": "BLOOMIFY_TABLE_RECEIPTS",
    "Bloomify_notifications": "BLOOMIFY_TABLE_NOTIFICATIONS",
    "Bloomify_designs": "BLOOMIFY_TABLE_DESIGNS",
    "Bloomify_design_jobs": "BLOOMIFY_TABLE_DESIGN_JOBS",
    "Bloomify_design_revisions": "BLOOMIFY_TABLE_DESIGN_REVISIONS",
    "Bloomify_order_items": "BLOOMIFY_TABLE_ORDER_ITEMS",
    "Bloomify_order_status_history": "BLOOMIFY_TABLE_STATUS_HISTORY",
}


def call(method, path, body=None):
    base = os.environ["N8N_BASE_URL"].rstrip("/")
    req = urllib.request.Request(base + path, method=method)
    req.add_header("X-N8N-API-KEY", os.environ["N8N_API_KEY"])
    req.add_header("Content-Type", "application/json")
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data, timeout=45) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {"error": e.read()[:200].decode("utf-8", "replace")}
    except Exception as e:  # rangkaian
        return 0, {"error": str(e)}


def main():
    apply = "--apply" in sys.argv
    tables = json.loads(SCHEMA.read_text(encoding="utf-8"))["tables"]

    print(f"{len(tables)} jadual dalam schema.json")
    if not apply:
        for t in tables:
            print(f"  {t['name']:<32} {len(t['columns'])} lajur")
        print("\nPratonton sahaja. Tambah --apply untuk mencipta.")
        return

    if not (os.environ.get("N8N_BASE_URL") and os.environ.get("N8N_API_KEY")):
        sys.exit("RALAT: N8N_BASE_URL dan N8N_API_KEY diperlukan.")

    status, _ = call("GET", "/api/v1/data-tables")
    if status != 200:
        print(f"API Data Table tidak tersedia (HTTP {status}).")
        print("Cipta secara manual mengikut n8n/DATA-TABLES.md")
        return

    ids = json.loads(IDS.read_text(encoding="utf-8")) if IDS.exists() else {}
    ok = fail = 0
    for t in tables:
        body = {"name": t["name"],
                "columns": [{"name": c["name"], "type": c["type"]} for c in t["columns"]]}
        st, res = call("POST", "/api/v1/data-tables", body)
        if st in (200, 201):
            tid = res.get("id") or res.get("data", {}).get("id")
            print(f"  OK    {t['name']:<32} {tid}")
            if t["name"] in PLACEHOLDER and tid:
                ids[PLACEHOLDER[t["name"]]] = tid
            ok += 1
        else:
            print(f"  GAGAL {t['name']:<32} HTTP {st} {str(res)[:90]}")
            fail += 1

    IDS.write_text(json.dumps(ids, indent=2), encoding="utf-8")
    print(f"\n{ok} dicipta, {fail} gagal. ids.json: {len(ids)} kunci.")
    if fail:
        print("Jadual yang gagal mesti dicipta manual (n8n/DATA-TABLES.md).")


if __name__ == "__main__":
    main()
