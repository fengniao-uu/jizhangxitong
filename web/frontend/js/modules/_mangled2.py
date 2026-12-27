import sys
raw = open("reminders.js", encoding="utf-8").read()
# For each line, count "high bytes that are NOT clean CJK". Mangled GBK-as-UTF8 produces
# chars in ranges like U+4E00? no - it produces random CJK-looking or PUA. The reliable signal:
# a line containing many chars in 0x20-0x7e PLUS replacement '?' or odd CJK.
# Simpler: find lines where decoding produced replacement char U+FFFD or where the raw byte
# pattern 'E6..E4..' GBK artifacts appear. Let's just dump every line containing U+FFFD or the
# known mojibake marker chars.
markers = ["\uFFFD", "\u93C8", "\u939F", "\u9394", "\u939B", "\u94BB"]
n = 0
for i, l in enumerate(raw.splitlines()):
    if "\uFFFD" in l or any(mk in l for mk in markers):
        n += 1
        sys.stdout.buffer.write(("%d: %s\n" % (i + 1, l[:90])).encode("utf-8", "replace"))
        if n > 60:
            break
sys.stdout.buffer.write(("\nlines_with_mojibake_markers=%d\n" % n).encode("ascii"))
