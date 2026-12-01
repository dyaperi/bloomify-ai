#!/usr/bin/env python3
"""Bloomify AI — pendayagunaan n8n melalui Public REST API (X-N8N-API-KEY).

Satu perintah, langkah 1–10:

  1. sahkan akses API          (401 = kunci salah/tiada)
  2. sahkan folder sasaran
  3. sahkan projek peribadi
  4. inventori sedia ada       (tiada pertindihan)
  5. cipta 17 Data Table       (idempotent)
  6. selesaikan placeholder    (dalam memori, JSON sumber tidak diubah)
  7. import 16 workflow        (WF01 dahulu)
  8. pengesahan baca-semula   (nama, nod, sambungan, active=false)
  9. laporan sebenar           (n8n/apply-report.json)

Kunci API TIDAK PERNAH dicetak. Ia dibaca daripada persekitaran sahaja.

    export N8N_BASE_URL="https://n8n.demoappchat.com"
    export N8N_API_KEY="..."          # jangan tampal dalam sembang
    python scripts/n8n_apply.py                 # pratonton (tiada tulis)
    python scripts/n8n_apply.py --apply         # import sebenar
    python scripts/n8n_apply.py --apply --project-id <id> --folder-id <id>
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WF_DIR = ROOT / "n8n" / "workflows"
SCHEMA = ROOT / "n8n" / "data-tables" / "schema.json"
IDS = ROOT / "n8n" / "ids.json"
REPORT = ROOT / "n8n" / "apply-report.json"

TABLE_TOKEN = {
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
PATTERN = re.compile(r"BLOOMIFY_[A-Z0-9_]+")


# ---------------------------------------------------------------- klien API
class Api:
    def __init__(self, base: str, key: str):
        self.base = base.rstrip("/")
        self._key = key            # tidak pernah dicetak

    def call(self, method: str, path: str, body=None, retries: int = 3):
        url = self.base + path
        data = json.dumps(body).encode() if body is not None else None
        for attempt in range(retries):
            req = urllib.request.Request(url, method=method, data=data)
            req.add_header("X-N8N-API-KEY", self._key)
            req.add_header("Accept", "application/json")
            if data:
                req.add_header("Content-Type", "application/json")
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    raw = r.read()
                    return r.status, (json.loads(raw) if raw else {})
            except urllib.error.HTTPError as e:
                raw = e.read()
                try:
                    payload = json.loads(raw) if raw else {}
                except json.JSONDecodeError:
                    payload = {"message": raw[:300].decode("utf-8", "replace")}
                if e.code == 429 and attempt < retries - 1:
                    wait = int(e.headers.get("Retry-After") or 8)
                    print(f"   429 — tunggu {wait}s")
                    time.sleep(wait)
                    continue
                return e.code, payload
            except Exception as e:                      # rangkaian
                if attempt < retries - 1:
                    time.sleep(2 * (attempt + 1))
                    continue
                return 0, {"message": str(e)}
        return 0, {"message": "retry habis"}

    def all(self, path: str):
        """Kumpul semua halaman (cursor n8n: nextCursor)."""
        items, cursor, seen = [], None, 0
        while True:
            sep = "&" if "?" in path else "?"
            p = f"{path}{sep}limit=100" + (f"&cursor={cursor}" if cursor else "")
            status, body = self.call("GET", p)
            if status != 200:
                return status, items, body
            items += [x for x in (body.get("data") or []) if isinstance(x, dict)]
            cursor = body.get("nextCursor")
            seen += 1
            if not cursor or seen > 50:
                return 200, items, {}


def pick_id(res):
    """n8n kadangkala membalut objek dalam {data: ...}; jangan andaikan bentuk."""
    if isinstance(res, dict):
        if res.get("id"):
            return res["id"]
        d = res.get("data")
        if isinstance(d, dict):
            return d.get("id")
        if isinstance(d, list) and d and isinstance(d[0], dict):
            return d[0].get("id")
    return None


def err_text(body) -> str:
    if isinstance(body, dict):
        msg = body.get("message") or body.get("error")
        if isinstance(msg, dict):
            msg = msg.get("message") or json.dumps(msg)[:120]
        return str(msg)[:160] if msg else ""
    return str(body)[:160]


# ------------------------------------------------------- langkah 1–4: audit
def step_auth(api: Api) -> dict:
    status, body = api.call("GET", "/api/v1/workflows?limit=1")
    if status == 200:
        return {"status": "OK", "http": status,
                "workflows": len(body.get("data", []))}
    if status == 401:
        return {"status": "GAGAL", "http": 401,
                "nota": "Kunci API tiada/tidak sah — tiada satu pun ditulis."}
    return {"status": "GAGAL", "http": status, "nota": err_text(body)}


def step_projects(api: Api) -> dict:
    out = {}
    for path in ("/api/v1/projects", "/api/v1/folders"):
        status, body = api.call("GET", path)
        out[path] = {"http": status, "nota": err_text(body) if status != 200 else "disokong"}
    return out


def resolve_folder(api: Api, folder_id: str, folder_name: str) -> dict:
    """Public API tiada endpoint folder. Sahkan melalui workflow sedia ada."""
    status, items, _ = api.all("/api/v1/workflows")
    if status != 200:
        return {"status": "TIDAK DIKETAHUI", "http": status}
    match = [w for w in items if w.get("id") == folder_id]
    if match:
        return {"status": "DITEMUI", "id": folder_id, "name": match[0].get("name")}
    return {"status": "TIDAK DISAHKAN",
            "id": folder_id,
            "name": folder_name,
            "nota": ("Public API tidak menyenaraikan folder, jadi keahlian folder "
                     f"'{folder_name}' ({folder_id}) hanya boleh disahkan di UI.")}


# ------------------------------------------------------- langkah 5: jadual
def step_tables(api: Api, apply: bool, ids: dict) -> dict:
    tables = json.loads(SCHEMA.read_text(encoding="utf-8"))["tables"]
    status, existing, body = api.all("/api/v1/data-tables")
    if status == 404:
        return {"status": "TIDAK DISOKONG", "http": 404,
                "nota": "Endpoint Data Table tiada — cipta manual (n8n/DATA-TABLES.md).",
                "jadual_dalam_schema": len(tables)}
    if status != 200:
        return {"status": "GAGAL", "http": status, "nota": err_text(body)}

    by_name = {t.get("name"): t for t in existing}
    created, skipped, failed = [], [], []
    for t in tables:
        name, ph = t["name"], TABLE_TOKEN[t["name"]]
        if name in by_name:
            ids[ph] = by_name[name].get("id")
            skipped.append({"name": name, "id": ids[ph]})
            continue
        if not apply:
            created.append({"name": name, "id": "(pratonton)"})
            continue
        cols = [{"name": c["name"], "type": c["type"]} for c in t["columns"]]
        st, res = api.call("POST", "/api/v1/data-tables",
                           {"name": name, "columns": cols})
        tid = pick_id(res)
        if st in (200, 201) and tid:
            # baca semula: bukti, bukan andaian
            chk_st, chk = api.call("GET", f"/api/v1/data-tables/{tid}")
            cols_back = len((chk or {}).get("columns") or [])
            ids[ph] = tid
            created.append({"name": name, "id": tid, "http": st,
                            "kolum_dibaca_semula": cols_back if chk_st == 200 else None,
                            "kolum_dihantar": len(cols)})
        else:
            failed.append({"name": name, "http": st, "nota": err_text(res)})

    # ids.json lama tidak boleh dipercayai: token jadual yang tiada dalam
    # senarai sebenar dibuang supaya workflow tidak menunjuk ke jadual hantu.
    for name, ph in TABLE_TOKEN.items():
        if name not in by_name:
            ids.pop(ph, None)

    return {"status": "OK", "jumlah_schema": len(tables),
            "sedia_ada": len(skipped), "dicipta": len(created), "gagal": len(failed),
            "butiran_dicipta": created, "butiran_gagal": failed}


# ------------------------------------------- langkah 6–8: workflow import
def load_workflows():
    files = sorted(WF_DIR.glob("*.json"))
    out = []
    for f in files:
        d = json.loads(f.read_text(encoding="utf-8"))
        out.append((f, d))
    return out


def wf01_first(wfs):
    return sorted(wfs, key=lambda x: 0 if x[0].name.startswith("WF01") else 1)


def resolve(text: str, ids: dict) -> tuple[str, list]:
    missing = [p for p in set(PATTERN.findall(text)) if p not in ids]
    for k, v in ids.items():
        text = text.replace(k, str(v))
    return text, sorted(missing)


def step_workflows(api: Api, apply: bool, ids: dict,
                   project_id: str | None, folder_id: str | None) -> dict:
    status, existing, body = api.all("/api/v1/workflows")
    if status != 200:
        return {"status": "GAGAL", "http": status, "nota": err_text(body)}
    by_name = {w.get("name"): w for w in existing}

    ids.pop("BLOOMIFY_WF01_ID", None)   # id lama tidak dipercayai
    imported, skipped, failed = [], [], []
    wfs = wf01_first(load_workflows())
    for path, d in wfs:
        name = d.get("name", path.stem)
        if name in by_name:
            w = by_name[name]
            skipped.append({"tindakan": "dilangkau", "name": name, "id": w.get("id")})
            if path.name.startswith("WF01"):
                ids["BLOOMIFY_WF01_ID"] = w.get("id")
            continue

        raw = json.dumps({"nodes": d["nodes"], "connections": d["connections"]})
        rawname = json.dumps(name)
        _, miss = resolve(raw + rawname, ids)
        if miss:
            failed.append({"name": name, "nota": f"placeholder belum selesai: {miss}"})
            continue
        nodes = json.loads(resolve(raw, ids)[0])
        if not apply:
            imported.append({"name": name, "id": "(pratonton)",
                             "nod": len(nodes["nodes"])})
            continue

        payload = {"name": name,
                   "nodes": nodes["nodes"],
                   "connections": nodes["connections"],
                   "settings": d.get("settings", {"executionOrder": "v1"})}
        if project_id:
            payload["projectId"] = project_id
        if folder_id:
            payload["folderId"] = folder_id

        st, res = api.call("POST", "/api/v1/workflows", payload)
        if st == 400 and (project_id or folder_id):
            # medan tidak dikenali oleh versi ini — cuba semula tanpa medan tersebut
            payload.pop("projectId", None)
            payload.pop("folderId", None)
            st, res = api.call("POST", "/api/v1/workflows", payload)
            note = "projectId/folderId ditolak — workflow diimport ke root projek peribadi"
        else:
            note = ""

        wid = pick_id(res)
        if st not in (200, 201) or not wid:
            failed.append({"name": name, "http": st, "nota": err_text(res)})
            continue

        # pengesahan baca-semula
        chk_st, chk = api.call("GET", f"/api/v1/workflows/{wid}")
        ok = (chk_st == 200
              and chk.get("name") == name
              and len(chk.get("nodes") or []) == len(nodes["nodes"])
              and len(chk.get("connections") or {}) == len(nodes["connections"]))
        act = chk.get("active") if chk_st == 200 else None
        if chk_st == 200 and act is True:
            api.call("POST", f"/api/v1/workflows/{wid}/deactivate")
            act = False
            note = (note + "; " if note else "") + "workflow aktif — dinyahaktifkan"

        imported.append({"tindakan": "diimport", "name": name, "id": wid, "http": st,
                         "nod": len(nodes["nodes"]),
                         "nod_dibaca": len(chk.get("nodes") or []) if chk_st == 200 else None,
                         "aktif": act, "sah": ok, "nota": note})
        if path.name.startswith("WF01"):
            ids["BLOOMIFY_WF01_ID"] = wid

    return {"status": "OK" if not failed else "SEBAHAGIAN",
            "jumlah_fail": len(wfs), "diimport": len(imported),
            "dilangkau_sedia_ada": len(skipped), "gagal": len(failed),
            "butiran": imported + skipped, "butiran_gagal": failed}


# ------------------------------------------------------------------ utama
def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="tulis ke n8n (lalai: pratonton)")
    ap.add_argument("--project-id", default=os.environ.get("N8N_PROJECT_ID"))
    ap.add_argument("--folder-id", default=os.environ.get("N8N_FOLDER_ID"))
    args = ap.parse_args()

    base = os.environ.get("N8N_BASE_URL", "").strip()
    key = os.environ.get("N8N_API_KEY", "").strip()
    if not base or not key:
        print("RALAT: N8N_BASE_URL dan N8N_API_KEY mesti ditetapkan dalam persekitaran.")
        print("       (Skrip ini tidak menerima kunci melalui argumen atau fail.)")
        return 2

    api = Api(base, key)
    mode = "APPLY" if args.apply else "PRATONTON"
    print(f"Bloomify AI — pendayagunaan n8n  [{mode}]")
    print(f"  URL      : {base}")
    print(f"  Kunci    : ditetapkan ({len(key)} aksara, tidak dicetak)")
    print(f"  Folder   : {args.folder_id or 'tidak dinyatakan'}")
    print(f"  Projek   : {args.project_id or 'lalai (projek peribadi)'}\n")

    rep = {"mode": mode, "base_url": base, "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S%z")}

    print("1) Semak akses API…")
    rep["akses"] = step_auth(api)
    if rep["akses"]["status"] != "OK":
        print(f"   GAGAL — HTTP {rep['akses'].get('http')}: {rep['akses'].get('nota','')}")
        print("   BERHENTI. Tiada apa-apa ditulis.")
        return 3
    print("   OK — akses baca disahkan.")

    print("2) Semak endpoint projek/folder…")
    rep["endpoint_projek_folder"] = step_projects(api)
    for k, v in rep["endpoint_projek_folder"].items():
        print(f"   {k:<22} HTTP {v['http']} {v.get('nota','')}")

    print("3) Sahkan folder sasaran…")
    rep["folder"] = resolve_folder(api, args.folder_id or "", "Bloomify AI")
    print(f"   {rep['folder']['status']} {args.folder_id or ''}")

    ids = {}
    if IDS.exists():
        ids = json.loads(IDS.read_text(encoding="utf-8"))
    print(f"4) ids.json sedia ada: {len(ids)} kunci.")

    print("5) Data Table…")
    rep["data_tables"] = step_tables(api, args.apply, ids)
    dt = rep["data_tables"]
    print(f"   {dt['status']}: {dt.get('sedia_ada',0)} sedia ada, "
          f"{dt.get('dicipta',0)} dicipta, {dt.get('gagal',0)} gagal")

    print("6) Import workflow…")
    rep["workflows"] = step_workflows(api, args.apply, ids, args.project_id, args.folder_id)
    wf = rep["workflows"]
    print(f"   {wf['status']}: {wf.get('diimport',0)} diimport, "
          f"{wf.get('dilangkau_sedia_ada',0)} dilangkau, {wf.get('gagal',0)} gagal")
    for f in wf.get("butiran_gagal", [])[:5]:
        print(f"     GAGAL {f['name'][:48]} — {f.get('nota','')}")

    if args.apply:
        IDS.write_text(json.dumps(ids, indent=2), encoding="utf-8")
        REPORT.write_text(json.dumps(rep, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"\nids.json: {len(ids)} kunci. Laporan: {REPORT.relative_to(ROOT)}")
        print("Langkah manual: pilih credential pada setiap nod (n8n memadankan ikut ID, bukan nama).")
    else:
        print("\nPRATONTON sahaja. Tiada apa-apa ditulis. Tambah --apply.")

    return 0 if wf["status"] in ("OK", "SEBAHAGIAN") else 1


if __name__ == "__main__":
    sys.exit(main())
