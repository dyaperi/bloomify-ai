#!/usr/bin/env python3
"""Isi placeholder dalam workflow JSON selepas Data Table & WF01 dicipta.

Guna:
    python n8n/tools/set-ids.py --check                 # senarai placeholder belum diisi
    python n8n/tools/set-ids.py --map n8n/ids.json      # ganti semua
    python n8n/tools/set-ids.py --map n8n/ids.json --dry-run

Contoh n8n/ids.json:
{
  "BLOOMIFY_WF01_ID": "A1b2C3d4E5f6G7h8",
  "BLOOMIFY_TABLE_ORDERS": "tbl_orders_9xK2mQ",
  "BLOOMIFY_TABLE_FLOWERS": "tbl_flowers_7pLm3Z"
}

n8n/ids.json TIDAK di-commit (dalam .gitignore) kerana ia khusus kepada instance.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]          # .../bloomify-ai
WF_DIR = ROOT / "n8n" / "workflows"
PATTERN = re.compile(r"BLOOMIFY_[A-Z0-9_]+")


def placeholders(text):
    return sorted(set(PATTERN.findall(text)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--map", help="fail JSON pemetaan placeholder -> nilai")
    ap.add_argument("--check", action="store_true", help="senarai placeholder belum diisi")
    ap.add_argument("--dry-run", action="store_true", help="tunjuk perubahan tanpa menulis")
    args = ap.parse_args()

    files = sorted(WF_DIR.glob("*.json"))
    if not files:
        sys.exit(f"Tiada workflow JSON dalam {WF_DIR}")

    if args.check or not args.map:
        found = {}
        for f in files:
            for p in placeholders(f.read_text(encoding="utf-8")):
                found.setdefault(p, []).append(f.name)
        if not found:
            print("Tiada placeholder. Semua workflow sudah lengkap.")
            return
        print(f"{len(found)} placeholder belum diisi:\n")
        for p in sorted(found):
            print(f"  {p:<32} {len(found[p])} fail")
        print("\nIsi dengan: python n8n/tools/set-ids.py --map n8n/ids.json")
        return

    mapping = json.loads(Path(args.map).read_text(encoding="utf-8"))
    unknown = set(mapping) - set().union(*(set(placeholders(f.read_text(encoding="utf-8"))) for f in files))
    if unknown:
        print(f"Amaran: kunci tidak digunakan: {', '.join(sorted(unknown))}")

    changed = 0
    for f in files:
        text = f.read_text(encoding="utf-8")
        original = text
        for key, value in mapping.items():
            text = text.replace(key, value)
        if text != original:
            remaining = placeholders(text)
            if args.dry_run:
                print(f"[dry-run] {f.name}: {len(remaining)} placeholder tinggal")
            else:
                f.write_text(text, encoding="utf-8", newline="\n")
                print(f"ditulis  {f.name}: {len(remaining)} placeholder tinggal")
            changed += 1

    print(f"\n{changed} fail {'akan' if args.dry_run else ''} dikemas kini.")
    if not args.dry_run and changed:
        print("Seterusnya: import setiap JSON ke n8n mengikut docs/n8n-import-guide.md")


if __name__ == "__main__":
    main()
