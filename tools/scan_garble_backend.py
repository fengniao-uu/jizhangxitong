import pathlib, re, io
ROOT = pathlib.Path(r"D:\GitHub_智能记账")
out = io.StringIO()

def recoverable(run):
    try:
        fixed = run.encode("gb18030").decode("utf-8")
    except Exception:
        return None
    if fixed == run or "\ufffd" in fixed:
        return None
    if not any(("\u4e00" <= c <= "\u9fff") or ord(c) >= 0x10000 for c in fixed):
        return None
    return fixed

files = [ROOT/"web/frontend/sw.js", ROOT/"web/frontend/manifest.json"]
for p in (ROOT/"web/backend").rglob("*.py"):
    if "__pycache__" in p.parts or ".venv" in p.parts or ".bak" in p.name:
        continue
    files.append(p)

for p in files:
    if not p.exists():
        continue
    text = p.read_bytes().decode("utf-8-sig")
    for i, ln in enumerate(text.splitlines(), 1):
        for m in re.finditer(r"[\u4e00-\u9fff\uf900-\ufaff]+", ln):
            f = recoverable(m.group(0))
            if f:
                out.write("%s:L%d  %s -> %s   | %s\n" % (
                    p.relative_to(ROOT), i,
                    " ".join(format(ord(c),"4x") for c in m.group(0)),
                    " ".join(format(ord(c),"4x") for c in f),
                    ln.strip()[:90]))
(ROOT/"tools/garble_backend.txt").write_text(out.getvalue(), encoding="utf-8")
print("backend/suspect lines:", out.getvalue().count("\n"))
