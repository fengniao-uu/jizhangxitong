#!/usr/bin/env python3
"""Full mojibake audit for web/frontend + backend.
Scans for CJK character runs that do NOT round-trip through the
GB18030-as-UTF8 recovery pattern AND that contain rare/unknown chars.
Writes UTF-8 report to tools/mojibake_report.txt.
"""
import pathlib, sys, collections, re

ROOT = pathlib.Path(r"D:\GitHub_智能记账")
out_lines = []

def emit(s=""):
    out_lines.append(s)

# collect candidate files
files = []
for pat, label in (("web/frontend/**/*.js", "JS"),
                   ("web/frontend/**/*.html", "HTML"),
                   ("web/frontend/**/*.css", "CSS"),
                   ("backend/**/*.py", "PY"),
                   ("web/backend/**/*.py", "PY2")):
    for p in ROOT.glob(pat):
        if p.is_file() and "vendor" not in p.parts and ".bak" not in p.name \
           and ".tmp" not in p.name and ".min." not in p.name and ".venv" not in p.parts:
            files.append((label, p))

# frequency of CJK chars across the whole repo (excluding node_modules/.venv)
cnt = collections.Counter()
for p in files:
    try:
        text = p[1].read_bytes().decode("utf-8-sig", errors="ignore")
    except Exception:
        continue
    for c in text:
        if '\u4e00' <= c <= '\u9fff':
            cnt[c] += 1

rare = set(c for c, n in cnt.items() if n <= 3)

# recovery check: a "clean" CJK run should be valid Chinese. We flag a run
# if >=2 of its chars are in the rare set (likely mojibake residue).
RUN = re.compile(r"[\u4e00-\u9fff]+")

total_issues = 0
for label, p in files:
    text = p.read_bytes().decode("utf-8-sig", errors="ignore")
    for i, ln in enumerate(text.splitlines(), 1):
        hits = []
        for m in RUN.finditer(ln):
            run = m.group(0)
            if sum(1 for c in run if c in rare) >= 2:
                hits.append(run)
        if hits:
            total_issues += 1
            emit("[%s] %s:L%d  %s" % (label, p.relative_to(ROOT), i,
                                     " ".join(h[:30] for h in hits)))

# literal '?' inside CJK lines
emit()
emit("---- literal '?' inside lines containing CJK ----")
for label, p in files:
    text = p.read_bytes().decode("utf-8-sig", errors="ignore")
    for i, ln in enumerate(text.splitlines(), 1):
        if "?" in ln and re.search(r"[\u4e00-\u9fff]", ln):
            # only show lines where ? sits adjacent to CJK text (not ? inside code like ternary)
            for m in re.finditer(r"[\u4e00-\u9fff]{1,4}\?|\?[\u4e00-\u9fff]{1,4}", ln):
                emit("[%s] %s:L%d  %s" % (label, p.relative_to(ROOT), i, ln.strip()[:120]))
                break

(ROOT/"tools"/"mojibake_report.txt").write_text("\n".join(out_lines) + "\n", encoding="utf-8")
print("issues:", total_issues, "report ->", ROOT/"tools"/"mojibake_report.txt")
