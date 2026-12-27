"""Re-runnable garble audit.

Run:
    python tools/check_garbled.py

Scans all frontend JS/CSS/HTML and backend PY source files for mojibake
(garbled CJK) and broken HTML closing tags. Read-only; makes no changes.
Uses the confirmed-garbled character set in _rare_set.json (validated:
0 false positives on this project's legitimate Chinese).

Exit code: 0 = clean, 1 = issues found.
"""
import glob, os, re, json, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RARE = set(json.load(open(os.path.join(ROOT, 'tools', '_rare_set.json'), encoding='utf-8')))


def collect(patterns):
    files = []
    for pat in patterns:
        files += glob.glob(os.path.join(ROOT, pat), recursive=True)
    out = []
    for f in set(files):
        b = os.path.basename(f)
        if any(b.endswith(s) for s in ('.bak', '.bak2', '.bak3', '.bak_final',
                                       '.bak_orig', '.final', '.tmp', '.new')):
            continue
        if '.min.' in b or 'node_modules' in f or '.venv' in f:
            continue
        out.append(f)
    return sorted(out)


def line_garbled(line):
    runs = re.findall('[\u4e00-\u9fff\u3400-\u4dbf]+', line)
    return any(sum(1 for c in r if c in RARE) >= 2 for r in runs)


js_files = collect([r'web/frontend/**/*.js'])
css_files = collect([r'web/frontend/**/*.css'])
html_files = collect([r'web/frontend/**/*.html'])
py_files = collect([r'web/backend/**/*.py'])

total = 0
for label, files in (('JS', js_files), ('CSS', css_files),
                     ('HTML', html_files), ('PY', py_files)):
    for f in files:
        for i, l in enumerate(open(f, encoding='utf-8').read().splitlines(), 1):
            if line_garbled(l):
                total += 1
                print('[%s] %s:L%d  %s' % (label, os.path.relpath(f, ROOT), i, l.strip()[:100]))

# broken closing tags in JS
broken_re = re.compile(r'[!?]/(span|div|button|th|td|label|tr|option|select|h\d)>')
for f in js_files:
    for i, l in enumerate(open(f, encoding='utf-8').read().splitlines(), 1):
        for m in broken_re.finditer(l):
            total += 1
            print('[TAG] %s:L%d  %s' % (os.path.relpath(f, ROOT), i, l.strip()[:100]))

print()
print('Total issues: %d' % total)
sys.exit(0 if total == 0 else 1)
