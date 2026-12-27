import re, pathlib, sys

base = sys.argv[1]
rel = "web" + "/" + "frontend" + "/js/dashboard.js"
p = pathlib.Path(base) / rel
text = p.read_bytes().decode("utf-8-sig")
lines = text.splitlines()
out = []


def ctx(n, w=2):
    for i in range(n - 1 - w, n + w):
        if 0 <= i < len(lines):
            out.append("L%d: %r" % (i + 1, lines[i][:400]))
    out.append("")


for n in (59, 368, 798, 986):
    ctx(n)

# string literals containing ?
for i, ln in enumerate(lines, 1):
    for m in re.finditer(r'"[^"\\]{0,60}\?[^"\\]{0,60}"|`[^`]{0,60}\?[^`]{0,60}`', ln):
        s = m.group(0)
        if re.search(r"[\u4e00-\u9fff]", s):
            out.append("QMARK L%d: %r" % (i, s))

pathlib.Path(base + r"\tools\report2.txt").write_text("\n".join(out), encoding="ascii", errors="replace")
print("lines:", len(out))
