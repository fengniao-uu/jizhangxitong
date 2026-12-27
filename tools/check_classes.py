import pathlib, re
ROOT = pathlib.Path(r"D:\GitHub_智能记账")

def used_classes(mod):
    rb = (ROOT/"web/frontend/js/modules"/mod).read_bytes().decode("utf-8-sig")
    toks = set()
    for c in re.findall(r'class="([^"]*)"', rb):
        for t in c.split():
            toks.add(t)
    return toks

defn = set()
for css in ("style.css", "tailwind-utilities.css"):
    t = (ROOT/"web/frontend/css"/css).read_bytes().decode("utf-8-sig")
    # match class selectors like .foo, .foo\/bar, .hover\:x:hover
    for m in re.finditer(r"\.([A-Za-z0-9]+(?:[\\:\/\-._]*[A-Za-z0-9]+)*)\s*[:{]", t):
        defn.add(m.group(1))

def norm(tok):
    return tok.replace("\\", "").replace(":", "")

for mod in ("recycle_bin.js", "settings.js", "reminders.js", "bills.js"):
    toks = used_classes(mod)
    missing = [t for t in sorted(toks) if norm(t) not in defn]
    print("=== %s  (%d class tokens, %d missing) ===" % (mod, len(toks), len(missing)))
    for m in missing:
        print("   ", m)
    print()
