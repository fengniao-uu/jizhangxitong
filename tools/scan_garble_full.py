import pathlib, re, io
ROOT = pathlib.Path(r"D:\GitHub_智能记账")
out = io.StringIO()

def cps(s):
    return " ".join(format(ord(c), "4x") for c in s)

targets = [
    ROOT/"web/frontend/js/dashboard.js",
    ROOT/"web/frontend/js/router.js",
    ROOT/"web/frontend/js/api.js",
    ROOT/"web/frontend/js/login.js",
    ROOT/"web/frontend/index.html",
] + [ROOT/"web/frontend/css/style.css",
     ROOT/"web/frontend/css/tailwind-utilities.css",
     ROOT/"web/frontend/mobile.html", ROOT/"web/frontend/sw.js"] + [ROOT/"web/frontend/js/modules"/m for m in
     ["admin.js","bills.js","lan.js","members.js","recycle_bin.js",
      "reminders.js","remote_access.js","reports.js","settings.js",
      "stats.js","ai_detect.js"]]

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

grand = 0
for p in targets:
    if not p.exists():
        continue
    lines = p.read_bytes().decode("utf-8-sig").splitlines()
    bad = []
    for i, ln in enumerate(lines):
        fffd = "\ufffd" in ln
        garbled = []
        for m in re.finditer(r"[\u4e00-\u9fff\uf900-\ufaff]+", ln):
            f = recoverable(m.group(0))
            if f:
                garbled.append((m.group(0), f))
        if fffd or garbled:
            bad.append((i + 1, fffd, garbled, ln.strip()[:110]))
    grand += len(bad)
    out.write("=== %s  (%d suspicious lines)\n" % (p.relative_to(ROOT), len(bad)))
    for ln, fffd, garbled, ctx in bad:
        out.write("L%d fffd=%s\n" % (ln, fffd))
        for r, fixed in garbled:
            out.write("    %s -> %s\n" % (cps(r), cps(fixed)))
        out.write("    ctx: %s\n" % ctx)
    out.write("\n")

(ROOT/"tools/garble_full.txt").write_text(out.getvalue(), encoding="utf-8")
print("wrote tools/garble_full.txt, suspicious lines:", grand)
