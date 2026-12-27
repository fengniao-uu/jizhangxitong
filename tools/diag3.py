import re, pathlib, sys

base = sys.argv[1]
d = pathlib.Path(base) / "web" / "frontend" / "js"


def runs_report(fname):
    p = d / fname
    text = p.read_bytes().decode("utf-8-sig")
    lines = text.splitlines()
    bad = 0
    total = 0
    for i, ln in enumerate(lines, 1):
        for m in re.finditer(r"[\u4e00-\u9fff]+", ln):
            total += 1
            run = m.group(0)
            fixed = None
            try:
                cand = run.encode("gbk").decode("utf-8")
                if cand and cand != run and re.fullmatch(r"[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef ]+", cand):
                    fixed = cand
            except Exception:
                pass
            if fixed:
                bad += 1
                cps = " ".join(format(ord(c), "x") for c in run)
                fcp = " ".join(format(ord(c), "x") for c in fixed)
                print("%s L%d bad_cps=%s -> fixed_cps=%s" % (fname, i, cps, fcp))
    print("%s: total_runs=%d recoverable=%d" % (fname, total, bad))
    return lines


for f in ("dashboard.js.bak_orig", "dashboard.js"):
    lines = runs_report(f)
print()
# show the key lines from bak_orig
bak = (d / "dashboard.js.bak_orig").read_bytes().decode("utf-8-sig").splitlines()
for i, ln in enumerate(bak, 1):
    if re.search(r"(VIP|label:|userRole|userNav)", ln) and re.search(r"[\u4e00-\u9fff]", ln):
        print("BAK L%d: %s" % (i, " ".join(format(ord(c), "4x") if ord(c) > 127 else c for c in ln[:200])))
