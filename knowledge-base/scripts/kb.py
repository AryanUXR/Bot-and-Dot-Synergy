#!/usr/bin/env python3
"""Blue Dots knowledge base helper. Standard library only.

  kb.py find <words...>       Where the library mentions these words: document, page/slide/section, line.
  kb.py diff <listing.json>   Compare a Drive folder listing with catalog.json: new, changed, gone.
  kb.py check                 Every catalogued file exists, its front matter matches the catalog,
                              and every document the index routes to is in the library.

The Drive listing for `diff` is the JSON that the Drive connector's search_files returns for
"'<folder id>' in ancestors" (a {"files": [...]} object), saved to a file. Answering never
touches Drive; only a sync does.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "catalog.json"


def load_catalog():
    return json.loads(CATALOG.read_text(encoding="utf-8"))


def front_matter(text):
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        return {}
    out = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            out[k.strip()] = v.strip()
    return out


def find(words):
    terms = [w.lower() for w in words]
    cat = load_catalog()
    hits = 0
    for doc in cat["documents"]:
        if not doc.get("file"):
            continue
        path = ROOT / doc["file"]
        if not path.exists():
            continue
        page = ""
        heading = "(start)"
        for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if line.startswith("## "):
                page = line[3:].strip()
                heading = page
            elif re.match(r"#{1,6} ", line):
                heading = line.lstrip("#").strip()
            marker = heading if not page or heading == page else f"{page} > {heading}"
            low = line.lower()
            if all(t in low for t in terms):
                hits += 1
                snippet = line.strip()
                if len(snippet) > 160:
                    snippet = snippet[:157] + "..."
                print(f"{doc['short_name']} | {marker} | {doc['file']}:{n} | {snippet}")
    if not hits:
        print("No match in the library. Check index.md for the topic, then treat it as not covered.")


def diff(listing_path):
    listing = json.loads(Path(listing_path).read_text(encoding="utf-8"))
    files = listing.get("files", listing if isinstance(listing, list) else [])
    cat = load_catalog()
    known = {d["drive_id"]: d for d in cat["documents"] if d.get("drive_id")}
    seen = set()
    changes = 0
    for f in files:
        if f.get("mimeType") == "application/vnd.google-apps.folder" or f.get("trashed"):
            continue
        fid = f["id"]
        seen.add(fid)
        if fid not in known:
            changes += 1
            print(f"NEW      {f.get('title')}  id={fid}  modified={f.get('modifiedTime')}  type={f.get('mimeType')}")
        elif f.get("modifiedTime") != known[fid].get("drive_modified"):
            changes += 1
            print(f"CHANGED  {known[fid]['short_name']}  id={fid}  was={known[fid].get('drive_modified')}  now={f.get('modifiedTime')}")
    for fid, d in known.items():
        if fid not in seen:
            changes += 1
            print(f"GONE     {d['short_name']}  id={fid}  (no longer in the folder; keep the local copy until the team confirms)")
    if not changes:
        print("No changes: the library matches the Drive folder.")


def check():
    cat = load_catalog()
    problems = 0
    for d in cat["documents"]:
        if not d.get("file"):
            print(f"MISSING  {d['short_name']}: {d.get('note', 'no file')}")
            continue
        path = ROOT / d["file"]
        if not path.exists():
            problems += 1
            print(f"ERROR    {d['short_name']}: {d['file']} not found")
            continue
        fm = front_matter(path.read_text(encoding="utf-8"))
        for key in ("short_name", "drive_id", "drive_modified"):
            if fm.get(key) != str(d.get(key)):
                problems += 1
                print(f"ERROR    {d['file']}: front matter {key}={fm.get(key)!r}, catalog says {d.get(key)!r}")
    index = ROOT / "index.md"
    if index.exists():
        text = index.read_text(encoding="utf-8")
        for d in cat["documents"]:
            if d["short_name"] not in text:
                print(f"NOTE     {d['short_name']} is in the catalog but the index never routes to it")
    else:
        problems += 1
        print("ERROR    index.md not found")
    print("check: ok" if not problems else f"check: {problems} problem(s)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in ("find", "diff", "check"):
        print(__doc__)
        sys.exit(2)
    cmd = sys.argv[1]
    if cmd == "find":
        find(sys.argv[2:])
    elif cmd == "diff":
        diff(sys.argv[2])
    else:
        check()
