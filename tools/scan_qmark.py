import pathlib, re, io
ROOT = pathlib.Path(r"D:\GitHub_智能记账")
out = io.StringIO()
# files that render UI text
files = [ROOT/"web/frontend/index.html", ROOT/"web/frontend/mobile.html", ROOT/"web/frontend/sw.js"]
files += [ROOT/"web/frontend/js/dashboard.js", ROOT/"web/frontend/js/router.js", ROOT/"web/frontend/js/api.js", ROOT/"web/frontend/js/login.js"]
files += [ROOT/"web/frontend/js/modules"/m for m in
          ["admin.js","ai_detect.js","bills.js","lan.js","members.js","recycle_bin.js",
           "reminders.js","remote_access.js","reports.js","settings.js","stats.js"]]
# Flag a '?' that sits immediately adjacent to a CJK char in a JS string or html attr
for p in files:
    if not p.exists():
        continue
    text = p.read_bytes().decode("utf-8-sig")
    for i, ln in enumerate(text.splitlines(), 1):
        # CJK immediately before ?
        for m in re.finditer(r"[\u4e00-\u9fff]\?|\?[\u4e00-\u9fff]", ln):
            # ignore common legit ternary like a ? "中文" — but a raw CJK? with no space is suspicious
            seg = ln[m.start()-1:m.end()+1]
            out.write("%s:L%d  %s\n" % (p.relative_to(ROOT), i, ln.strip()[:110]))
            break
(ROOT/"tools/garble_qmark.txt").write_text(out.getvalue(), encoding="utf-8")
print("qmark-adjacent lines:", out.getvalue().count("\n"))
