"""Independent garble detector.

Catches two classes that the GB18030 round-trip scanner can miss:
  A) A CJK run containing >=2 'rare' chars (chars that almost never appear in
     legitimate Chinese for this project). A garbled GBK-misread string is
     full of such rare CJK; a real Chinese phrase is not.
  B) A literal '?' sitting next to a CJK char (classic truncation garble).

Builds the rare-set from frequency across all active files so the detector
is self-calibrating and project-specific.
"""
import pathlib, re, collections, io, json

ROOT = pathlib.Path(r"D:\GitHub_智能记账")

def active_files():
    files = []
    fe = ROOT/"web/frontend"
    for p in fe.rglob("*"):
        if p.suffix in {".js",".html",".css"} and "vendor" not in p.parts:
            b = p.name
            if b.endswith((".bak",".bak2",".bak3",".bak_final",".bak_orig",".final",".tmp",".new",".orig",".b64.txt")):
                continue
            files.append(p)
    for p in (ROOT/"web/backend").rglob("*.py"):
        if "__pycache__" in p.parts or ".venv" in p.parts:
            continue
        files.append(p)
    return files

files = active_files()
cnt = collections.Counter()
for p in files:
    try:
        t = p.read_bytes().decode("utf-8-sig", errors="ignore")
    except Exception:
        continue
    for c in t:
        if "\u4e00" <= c <= "\u9fff":
            cnt[c] += 1

# rare = chars appearing 2 or fewer times in the entire project
rare = set(c for c, n in cnt.items() if n <= 2)

RUN = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]+")
out = io.StringIO()
hits = 0
for p in files:
    t = p.read_bytes().decode("utf-8-sig", errors="ignore")
    lines = t.splitlines()
    for i, ln in enumerate(lines, 1):
        flagged = []
        for m in RUN.finditer(ln):
            run = m.group(0)
            n_rare = sum(1 for c in run if c in rare)
            # a run of 3+ chars where 2+ are rare is very likely garble
            if len(run) >= 3 and n_rare >= 2:
                flagged.append((run, n_rare))
        # literal '?' adjacent to CJK
        if re.search(r"[\u4e00-\u9fff]\?|\?[\u4e00-\u9fff]", ln):
            flagged.append(("?CJK", 1))
        if flagged:
            hits += 1
            detail = " | ".join("%s(rare=%d)" % (r, n) for r, n in flagged if r != "?CJK")
            if "?CJK" in [f[0] for f in flagged]:
                detail += " | ?CJK"
            out.write("%s:L%d  %s\n" % (p.relative_to(ROOT), i, detail))
            out.write("   ctx: %s\n" % ln.strip()[:140])

(ROOT/"tools/garble_rare.txt").write_text(out.getvalue(), encoding="utf-8")
print("rare-set size:", len(rare), "total flagged lines:", hits)
print("report -> tools/garble_rare.txt")
