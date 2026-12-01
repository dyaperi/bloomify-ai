#!/usr/bin/env python3
"""Cipta Data Table n8n daripada n8n/data-tables/schema.json (idempotent).

Skrip ini HANYA menguruskan jadual; import workflow ada di
scripts/n8n_apply.py. Jadual yang sudah wujud dilangkau — tiada pertindihan.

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
    "Bloomify_materials": "BLOOMIFY_TABLE_MATERIALS",
    "Bloomify_guest_sessions": "BLOOMIFY_TABLE_GUEST_SESSIONS",
    "Bloomify_designs": "BLOOMIFY_TABLE_DESIGNS",
    "Bloomify_design_revisions": "BLOOMIFY_TABLE_DESIGN_REVISIONS",
    "Bloomify_saved_designs": "BLOOMIFY_TABLE_SAVED_DESIGNS",
    "Bloomify_orders": "BLOOMIFY_TABLE_ORDERS",
    "Bloomify_order_items": "BLOOMIFY_TABLE_ORDER_ITEMS",
    "Bloomify_quotations": "BLOOMIFY_TABLE_QUOTATIONS",
    "Bloomify_payments": "BLOOMIFY_TABLE_PAYMENTS",
    "Bloomify_receipts": "BLOOMIFY_TABLE_RECEIPTS",
    "Bloomify_deliveries": "BLOOMIFY_TABLE_DELIVERIES",
    "Bloomify_time_slots": "BLOOMIFY_TABLE_TIME_SLOTS",
    "Bloomify_notifications": "BLOOMIFY_TABLE_NOTIFICATIONS",
    "Bloomify_order_status_history": "BLOOMIFY_TABLE_STATUS_HISTORY",
    "Bloomify_business_settings": "BLOOMIFY_TABLE_BUSINESS_SETTINGS",
    "Bloomify_design_jobs": "BLOOMIFY_TABLE_DESIGN_JOBS",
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


def list_tables():
    status, res = call("GET", "/api/v1/data-tables?limit=250")
    if status != 200 or not isinstance(res, dict):
        return status, []
    return status, [t for t in (res.get("data") or []) if isinstance(t, dict)]


def main():
    apply = "--apply" in sys.argv
    tables = json.loads(SCHEMA.read_text(encoding="utf-8"))["tables"]

    print(f"{len(tables)} jadual dalam schema.json")
    if not (os.environ.get("N8N_BASE_URL") and os.environ.get("N8N_API_KEY")):
        sys.exit("RALAT: N8N_BASE_URL dan N8N_API_KEY diperlukan.")

    status, existing = list_tables()
    if status == 404:
        print("API Data Table tidak tersedia (HTTP 404).")
        print("Cipta secara manual mengikut n8n/DATA-TABLES.md")
        return
    if status != 200:
        print(f"Gagal menyenaraikan jadual (HTTP {status}). Tiada apa-apa dicipta.")
        return

    have = {t.get("name"): t.get("id") for t in existing}
    ids = json.loads(IDS.read_text(encoding="utf-8")) if IDS.exists() else {}
    ok = skip = fail = 0
    for t in tables:
        if t["name"] in have:
            print(f"  ADA   {t['name']:<32} {have[t['name']]}")
            ids[PLACEHOLDER[t["name"]]] = have[t["name"]]
            skip += 1
            continue
        if not apply:
            print(f"  {t['name']:<32} {len(t['columns'])} lajur")
            continue
        body = {"name": t["name"],
                "columns": [{"name": c["name"], "type": c["type"]} for c in t["columns"]]}
        st, res = call("POST", "/api/v1/data-tables", body)
        tid = res.get("id") if isinstance(res, dict) else None
        if st in (200, 201) and tid:
            chk_st, chk = call("GET", f"/api/v1/data-tables/{tid}")
            back = len(chk.get("columns") or []) if chk_st == 200 else None
            brand = "OK   " if back == len(body["columns"]) else "PESAN"
            print(f"  {brand} {t['name']:<32} {tid}  kolum={back}/{len(body['columns'])}")
            ids[PLACEHOLDER[t["name"]]] = tid
            ok += 1
        else:
            print(f"  GAGAL {t['name']:<32} HTTP {st} {str(res)[:90]}")
            fail += 1

    if apply:
        IDS.write_text(json.dumps(ids, indent=2), encoding="utf-8")
        print(f"\n{ok} dicipta, {skip} sudah ada, {fail} gagal. ids.json: {len(ids)} kunci.")
        if fail:
            print("Jadual yang gagal mesti dicipta manual (n8n/DATA-TABLES.md).")
    else:
        print(f"\nPratonton sahaja: {skip} sudah ada. Tambah --apply untuk mencipta.")


if __name__ == "__main__":
    main()
