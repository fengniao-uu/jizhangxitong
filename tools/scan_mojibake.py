#!/usr/bin/env python3
"""Detect recoverable GBK-misread-UTF8 mojibake in frontend sources (scan mode).
Run with --fix to repair in place. Reports written to UTF-8 file (console is GBK)."""
import json, re, sys, pathlib

ROOT = pathlib.Path(r"D:\GitHub_\u667a\u80fd\u8bb0\u8d26\web\frontend")
RUN = re.compile(r"[\u4e00-\u9fff\uf900-\ufaff]+")
FIX = "--fix" in sys.argv


def try_repair_run(run):
    try:
        raw = run.encode("gb18030")
    except UnicodeEncodeError:
        return None
    try:
        fixed = raw.decode("utf-8")
    except UnicodeDecodeError:
        return None
    if fixed == run or "\ufffd" in fixed:
        return None
    return fixed


files = [
    p for p in ROOT.rglob("*")
    if p.is_file() and p.suffix in {".js", ".html", ".css"}
    and "vendor" not in p.parts
    and ".bak" not in p.name and ".tmp" not in p.name and "mojibak" not in p.name
]

total = 0
for p in sorted(files):
    raw = p.read_bytes()
    bom = raw.startswith(b"\xef\xbb\xbf")
    text = raw.decode("utf-8-sig")
    newline = "\r\n" if "\r\n" in text else "\n"
    out_lines = []
    bad = 0
    samples = []
    for i, ln in enumerate(text.splitlines(), 1):
        if RUN.search(ln):
            fixed = RUN.sub(lambda m: try_repair_run(m.group(0)) or m.group(0), ln)
            if fixed != ln:
                bad += 1
                if len(samples) < 8:
                    samples.append((i, ln.strip()[:110], fixed.strip()[:110]))
                if FIX:
                    out_lines.append(fixed)
                    continue
        out_lines.append(ln)
    if bad:
        total += bad
        print()
        print("===", str(p.relative_to(ROOT)), ":", bad, "mojibake lines")
        for i, b, f in samples:
            print("  L%d BAD: %s" % (i, b))
            print("      FIX: %s" % f)
    if FIX and bad:
        data = newline.join(out_lines) + newline
        p.write_bytes((b"\xef\xbb\xbf" if bom else b"") + data.encode("utf-8"))

print()
print("TOTAL mojibake lines:", total, ("(fixed)" if FIX else "(scan only)"))
