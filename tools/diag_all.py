import re, pathlib, sys

base = pathlib.Path(sys.argv[1])
fe = base / "web" / "frontend"
files = [p for p in fe.rglob("*") if p.is_file() and p.suffix in {".js", ".html", ".css"}
         and "vendor" not in p.parts and ".bak" not in p.name and ".tmp" not in p.name]

REPAIR_PAT = re.compile(r"[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef ]+")

print("=" * 60)
print("PART 1: recoverable GBK-misread-UTF8 runs")
for p in sorted(files):
    text = p.read_bytes().decode("utf-8-sig")
    for i, ln in enumerate(text.splitlines(), 1):
        for m in re.finditer(r"[\u4e00-\u9fff]+", ln):
            run = m.group(0)
            for enc in ("gbk", "gb18030"):
                try:
                    cand = run.encode(enc).decode("utf-8")
                except Exception:
                    continue
                if cand != run and REPAIR_PAT.fullmatch(cand) and len(cand) >= 2:
                    cps = " ".join(format(ord(c), "x") for c in run)
                    fcp = " ".join(format(ord(c), "x") for c in cand)
                    print("%s L%d cps=%s -> %s" % (p.relative_to(fe), i, cps, fcp))
                break

print()
print("=" * 60)
print("PART 2: literal '?' inside CJK string literals / text")
for p in sorted(files):
    text = p.read_bytes().decode("utf-8-sig")
    for i, ln in enumerate(text.splitlines(), 1):
        if "?" in ln and re.search(r"[\u4e00-\u9fff]", ln):
            # show the ? with 25 chars of context around each ?
            for m in re.finditer(r".{0,25}\?.{0,25}", ln):
                seg = m.group(0)
                cps = " ".join(format(ord(c), "4x") if ord(c) > 127 else c for c in seg)
                print("%s L%d: %s" % (p.relative_to(fe), i, cps))

print()
print("=" * 60)
print("PART 3: raw HTML fragments that look like leaks")
# locate key UI strings
needles = ["批量删除", "优惠", "导入数据", "新增收支记录", "取消", "关闭"]
for p in sorted(files):
    text = p.read_bytes().decode("utf-8-sig")
    for i, ln in enumerate(text.splitlines(), 1):
        for nd in needles:
            if nd in ln:
                print("%s L%d [%s]: %s" % (
                    p.relative_to(fe), i, nd,
                    " ".join(format(ord(c), "4x") if ord(c) > 127 else c for c in ln.strip()[:150])))
                break
