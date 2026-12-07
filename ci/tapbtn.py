#!/usr/bin/env python3
"""Print "x y" for the primary green action button of the open bottom sheet.

Reads a raw framebuffer straight from the emulator, so no image library is needed.
Exits non-zero (with a reason on stderr) when no button-sized green area is found.
"""
import struct
import subprocess
import sys


def grab():
    raw = subprocess.run(["adb", "exec-out", "screencap"], capture_output=True).stdout
    if len(raw) < 24:
        sys.exit("empty screencap")
    w, h = struct.unpack("<II", raw[:8])
    if not (100 <= w <= 8000 and 100 <= h <= 8000):
        sys.exit("bad size %dx%d" % (w, h))
    body = b""
    for off in (12, 16):
        if len(raw) - off >= w * h * 3:
            body = raw[off:]
            break
    if not body:
        sys.exit("short frame: %d bytes for %dx%d" % (len(raw), w, h))
    stride = len(body) // h
    bpp = 4 if stride >= w * 4 else 3
    sys.stderr.write("frame %dx%d stride=%d bpp=%d\n" % (w, h, stride, bpp))
    return w, h, stride, bpp, body


def main():
    w, h, stride, bpp, body = grab()

    def px(x, y):
        i = y * stride + x * bpp
        return body[i], body[i + 1], body[i + 2]

    def green(c):
        r, g, b = c
        return g >= 70 and g > r + 28 and g > b + 8 and r < 140

    x_mid = int(w * 0.45)
    rows = []
    for y in range(h - 1, int(h * 0.55), -2):
        if not green(px(x_mid, y)):
            continue
        left = x_mid
        while left > 0 and green(px(max(0, left - 6), y)):
            left -= 6
        right = x_mid
        while right < w - 1 and green(px(min(w - 1, right + 6), y)):
            right += 6
        if (right - left) >= int(w * 0.35):
            rows.append((y, left, right))
    if not rows:
        sys.exit("no green button in the lower screen")
    ys = [r[0] for r in rows]
    top, bottom = min(ys), max(ys)
    mid_y = (top + bottom) // 2
    band = [r for r in rows if abs(r[0] - mid_y) <= 4] or rows
    left = min(r[1] for r in band)
    right = max(r[2] for r in band)
    sys.stderr.write("button rows %d..%d, x %d..%d\n" % (top, bottom, left, right))
    print(int((left + right) / 2), mid_y)


if __name__ == "__main__":
    main()
