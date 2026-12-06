#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generates the launcher icon (no external art)."""
import math
from PIL import Image, ImageDraw

S = 1024
GOLD = (214, 176, 96, 255)
GOLD_SOFT = (214, 176, 96, 90)
TOP = (18, 92, 64)
BOT = (7, 52, 36)


def gradient(size):
    img = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        c = tuple(int(TOP[i] + (BOT[i] - TOP[i]) * t) for i in range(3))
        d.line([(0, y), (size, y)], fill=c + (255,))
    return img


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def star8(cx, cy, r_out, r_in, rot=0.0):
    pts = []
    for i in range(16):
        r = r_out if i % 2 == 0 else r_in
        a = rot + i * math.pi / 8
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def build():
    base = gradient(S)
    d = ImageDraw.Draw(base)

    # faint geometric texture
    for i in range(-S, S * 2, 128):
        d.line([(i, 0), (i + S, S)], fill=(255, 255, 255, 10), width=2)

    cx = cy = S / 2
    # outer ring
    d.ellipse([cx - 360, cy - 360, cx + 360, cy + 360], outline=GOLD_SOFT, width=6)
    # khatam star
    d.polygon(star8(cx, cy, 300, 190), outline=GOLD, width=10)
    d.polygon(star8(cx, cy, 300, 190, rot=math.pi / 8), outline=GOLD_SOFT, width=6)
    # inner circle + crescent
    d.ellipse([cx - 96, cy - 96, cx + 96, cy + 96], outline=GOLD, width=9)
    d.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=GOLD)
    # small dots on the star tips
    for i in range(8):
        a = i * math.pi / 4
        x, y = cx + 348 * math.cos(a), cy + 348 * math.sin(a)
        d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=GOLD)

    icon = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    icon.paste(base, (0, 0), rounded_mask(S, int(S * 0.24)))

    sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    for dpi, px in sizes.items():
        out = icon.resize((px, px), Image.LANCZOS)
        out.save("app/src/main/res/mipmap-%s/ic_launcher.png" % dpi)
    icon.resize((512, 512), Image.LANCZOS).save("icon-512.png")
    print("icon written")


if __name__ == "__main__":
    build()
