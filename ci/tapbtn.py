#!/usr/bin/env python3
"""Locate the primary green action button of the open bottom sheet and print "x y".

Reads a raw framebuffer straight from the emulator so no image library is needed.
Exits non-zero when no button-sized green area is found in the lower part of the
screen, which lets the caller fall back to a computed position.
"""
import struct
import subprocess
import sys


def grab():
    raw = subprocess.run(["adb", "exec-out", "screencap"], capture_output=True, check=True).stdout
    if len(raw) < 16:
        sys.exit(1)
    w, h = struct.unpack("<II", raw[:8])
    if not (100 <= w <= 8000 and 100 <= h <= 8000):
        sys.exit(1)
    body = raw[12:]
    if len(body) < w * h * 4:
        body = raw[16:]
    if len(body) < w * h * 4:
        sys.exit(1)
    return w, h, body


def is_green(r, g, b):
    return g >= 70 and g > r + 28 and g > b + 8 and r < 140


def main():
    w, h, px = grab()
    stride = w * 4
    x_mid = int(w * 0.45)
    rows = []
    for y in range(h - 1, int(h * 0.55), -2):
        base = y * stride
        i = base + x_mid * 4
        b, g, r = px[i], px[i + 1], px[i + 2]
        if not is_green(r, g, b):
            continue
        # measure how wide the green run is on this row
        left = x_mid
        while left > 0:
            j = base + (left - 6) * 4
            if not is_green(px[j + 2], px[j + 1], px[j]):
                break
            left -= 6
        right = x_mid
        while right < w - 1:
            j = base + (right + 6) * 4
            if not is_green(px[j + 2], px[j + 1], px[j]):
                break
            right += 6
        if (right - left) >= int(w * 0.35):
            rows.append((y, left, right))
    if not rows:
        sys.exit(1)
    ys = [r[0] for r in rows]
    top, bottom = min(ys), max(ys)
    mid_y = (top + bottom) // 2
    band = [r for r in rows if abs(r[0] - mid_y) <= 4] or rows
    left = min(r[1] for r in band)
    right = max(r[2] for r in band)
    print(int((left + right) / 2), int(mid_y))


if __name__ == "__main__":
    main()
