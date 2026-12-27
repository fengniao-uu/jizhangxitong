import pathlib, re, collections, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = pathlib.Path(r"D:\GitHub_智能记账")

ui_files = [
    "web/frontend/css/style.css",
    "web/frontend/js/dashboard.js",
    "web/frontend/js/router.js",
    "web/frontend/index.html",
    "web/frontend/mobile.html",
    "web/frontend/sw.js",
] + ["web/frontend/js/modules/" + m for m in
     ["admin.js","bills.js","lan.js","members.js","recycle_bin.js",
      "reminders.js","remote_access.js","reports.js","settings.js",
      "stats.js","ai_detect.js"]]

# Build rare CJK set across the whole project (frontend + backend)
all_files = ui_files + [str(p.relative_to(ROOT)) for p in (ROOT/"web/backend").rglob("*.py")
                       if "__pycache__" not in p.parts]
cnt = collections.Counter()
for rel in all_files:
    p = ROOT/rel
    try:
        t = p.read_bytes().decode("utf-8-sig", "ignore")
    except Exception:
        continue
    for c in t:
        if "\u4e00" <= c <= "\u9fff":
            cnt[c] += 1
rare = set(c for c, n in cnt.items() if n <= 2)

RUN = re.compile(r"[\u4e00-\u9fff]+")
found = 0
for rel in ui_files:
    t = (ROOT/rel).read_bytes().decode("utf-8-sig", "ignore")
    for i, ln in enumerate(t.splitlines(), 1):
        for m in RUN.finditer(ln):
            r = m.group(0)
            if len(r) >= 3 and sum(1 for c in r if c in rare) >= 2:
                found += 1
                print("%s:L%d  %s   | ctx: %s" % (rel, i, r, ln.strip()[:90]))
print("total UI garble candidates:", found)
