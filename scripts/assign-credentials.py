#!/usr/bin/env python3
"""Berikan credential sedia ada kepada 20 nod Bloomify.

ID credential TIDAK boleh dibaca melalui API (/api/v1/credentials -> 403).
Dapatkan daripada UI: buka credential, ID ada dalam URL /credential/<ID>.

Isi n8n/credentials.json (tidak di-commit):
{
  "webhook":  {"type": "httpHeaderAuth", "id": "<ID>", "name": "<nama dalam UI>"},
  "supabase": {"type": "httpHeaderAuth", "id": "<ID>", "name": "..."},
  "gemini":   {"type": "httpHeaderAuth", "id": "<ID>", "name": "..."},
  "deepseek": {"type": "httpHeaderAuth", "id": "<ID>", "name": "..."}
}

Jika credential anda jenis asli n8n (contoh "supabaseApi", "googlePalmApi"),
tetapkan "type" itu — skrip akan guna predefinedCredentialType.

    python scripts/assign-credentials.py --check
    python scripts/assign-credentials.py --apply
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IDS = ROOT / "n8n" / "ids.json"
CREDS = ROOT / "n8n" / "credentials.json"


def api(method, path, body=None):
    base = os.environ["N8N_BASE_URL"].rstrip("/")
    req = urllib.request.Request(base + path, method=method)
    req.add_header("X-N8N-API-KEY", os.environ["N8N_API_KEY"])
    req.add_header("Content-Type", "application/json")
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data, timeout=60) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {"message": e.read()[:200].decode("utf-8", "replace")}


def target_for(node):
    t = node["type"]
    if t.endswith("webhook"):
        return "webhook"
    host = str(node.get("parameters", {}).get("url", ""))
    if "supabase.co" in host:
        return "supabase"
    if "googleapis.com" in host:
        return "gemini"
    if "deepseek.com" in host:
        return "deepseek"
    return None


def main():
    apply = "--apply" in sys.argv
    if not CREDS.exists():
        sys.exit(f"Tiada {CREDS}\nCipta fail itu dahulu (lihat docstring).")

    creds = json.loads(CREDS.read_text(encoding="utf-8"))
    ids = json.loads(IDS.read_text(encoding="utf-8"))
    missing = [k for k in ("webhook", "supabase", "gemini", "deepseek") if not creds.get(k, {}).get("id")]
    if missing:
        sys.exit(f"credential.json belum lengkap: {', '.join(missing)}")

    wf_ids = {k: v for k, v in ids.items() if k.startswith("WORKFLOW_")}
    print(f"{len(wf_ids)} workflow, 4 credential")

    total = assigned = 0
    for key, wid in sorted(wf_ids.items()):
        s, wf = api("GET", f"/api/v1/workflows/{wid}")
        if s != 200:
            print(f"  GAGAL baca {key} HTTP {s}")
            continue
        changed = 0
        for n in wf["nodes"]:
            tgt = target_for(n)
            if not tgt:
                continue
            total += 1
            c = creds[tgt]
            node = dict(n)
            if c["type"] == "httpHeaderAuth":
                node["credentials"] = {"httpHeaderAuth": {"id": c["id"], "name": c["name"]}}
                node["parameters"] = dict(node.get("parameters", {}),
                                          authentication="genericCredentialType",
                                          genericAuthType="httpHeaderAuth")
            else:
                node["credentials"] = {c["type"]: {"id": c["id"], "name": c["name"]}}
                node["parameters"] = dict(node.get("parameters", {}),
                                          authentication="predefinedCredentialType",
                                          nodeCredentialType=c["type"])
            n.clear()
            n.update(node)
            changed += 1
        if changed:
            body = {"name": wf["name"], "nodes": wf["nodes"], "connections": wf["connections"],
                    "settings": wf.get("settings") or {"executionOrder": "v1"}}
            if apply:
                s2, r = api("PUT", f"/api/v1/workflows/{wid}", body)
                ok = s2 in (200, 201)
                assigned += changed if ok else 0
                print(f"  {'OK   ' if ok else 'GAGAL'} {wf['name'][:44]:<46} {changed} nod")
            else:
                print(f"  [dry] {wf['name'][:44]:<46} {changed} nod")

    print(f"\nnod sasaran: {total} | diberi: {assigned if apply else 0}")
    if not apply:
        print("Tambah --apply untuk menulis.")


if __name__ == "__main__":
    main()
