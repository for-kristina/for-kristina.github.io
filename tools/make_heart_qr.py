"""
QR-сердце: цветное сердце внутри кода + открытка A6.

Запуск из папки heart-site:
    py tools/make_heart_qr.py https://for-kristina.github.io/

Результат:
    assets/qr/heart-qr-color.png
    assets/qr/card-heart-a6.png
    assets/qr/card-heart-a6.pdf
"""

import math
import os
import sys

import numpy as np
import qrcode
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PNG = os.path.join(ROOT, "assets", "qr", "heart-qr-color.png")
CARD_PNG = os.path.join(ROOT, "assets", "qr", "card-heart-a6.png")
CARD_PDF = os.path.join(ROOT, "assets", "qr", "card-heart-a6.pdf")

CREAM = (251, 243, 231)
ROSE = (201, 85, 106)
ROSE_SOFT = (247, 211, 220)
PLUM = (63, 36, 54)
MUTED = (165, 132, 118)
ROSE_DARK = (140, 55, 70)
FONT_DIR = r"C:\Windows\Fonts"


def font(name, size):
    try:
        return ImageFont.truetype(os.path.join(FONT_DIR, name), size)
    except OSError:
        return ImageFont.load_default()


def spaced_text(draw, xy, text, fnt, fill, spacing=6, anchor=None):
    widths = [draw.textlength(ch, font=fnt) for ch in text]
    total = sum(widths) + spacing * (len(text) - 1)
    x, y = xy
    if anchor == "mm":
        x -= total / 2
    for ch, w in zip(text, widths):
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += w + spacing
    return total


def heart_points(cx, cy, size, count=400):
    pts = []
    for i in range(count):
        t = 2 * math.pi * i / count
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * size / 17, cy + y * size / 17))
    return pts


def heart_mask(n, scale=1.12, cy=0.0):
    mask = np.zeros((n, n), dtype=bool)
    span = 2.0 / scale
    for yy in range(n):
        for xx in range(n):
            x = (xx + 0.5) / n * 2 - 1
            y = -((yy + 0.5) / n * 2 - 1)
            a = (x * span) ** 2 + (y * span - cy) ** 2 - 1
            if a * a * a - (x * span) ** 2 * (y * span - cy) ** 3 <= 0:
                mask[yy, xx] = True
    return mask


def make_matrix(url):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0)
    qr.add_data(url)
    qr.make(fit=True)
    return qr.get_matrix()


def draw_qr(m, mask, cell, quiet=4, bg=CREAM, bg_in=ROSE_SOFT):
    n = len(m)
    size = (n + quiet * 2) * cell
    img = Image.new("RGB", (size, size), bg)
    d = ImageDraw.Draw(img)

    for y in range(n):
        for x in range(n):
            if not mask[y][x]:
                continue
            x0 = (x + quiet) * cell
            y0 = (y + quiet) * cell
            d.rectangle((x0, y0, x0 + cell, y0 + cell), fill=bg_in)

    for y in range(n):
        for x in range(n):
            if not m[y][x]:
                continue
            x0 = (x + quiet) * cell
            y0 = (y + quiet) * cell
            d.rounded_rectangle(
                (x0, y0, x0 + cell - 0.5, y0 + cell - 0.5),
                radius=cell * 0.32,
                fill=ROSE if mask[y][x] else PLUM,
            )

    # центральное сердце (ECC H переживает)
    logo = 7
    lx0 = (n - logo) // 2
    ly0 = (n - logo) // 2
    for yy in range(ly0, ly0 + logo):
        for xx in range(lx0, lx0 + logo):
            x0 = (xx + quiet) * cell
            y0 = (yy + quiet) * cell
            d.rectangle((x0, y0, x0 + cell + 1, y0 + cell + 1), fill=bg_in)

    hx = (lx0 + logo / 2 + quiet) * cell
    hy = (ly0 + logo / 2 + quiet) * cell
    d.polygon(heart_points(hx, hy + cell * 1.4, cell * logo * 0.98), fill=ROSE)

    return img


def make_assets(url):
    m = make_matrix(url)
    n = len(m)
    mask = heart_mask(n)

    qr = draw_qr(m, mask, cell=26)
    os.makedirs(os.path.dirname(OUT_PNG), exist_ok=True)
    qr.save(OUT_PNG)

    # A6 при 300 dpi
    W, H = 1240, 1748
    card = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(card)
    spaced_text(d, (W / 2, 130), "ДЛЯ КРИСТИНЫ", font("segoeuil.ttf", 24), MUTED, spacing=11, anchor="mm")

    qr_size = 900
    qr_card = qr.resize((qr_size, qr_size), Image.LANCZOS)
    card.paste(qr_card, ((W - qr_size) // 2, 260))

    y = 260 + qr_size
    spaced_text(d, (W / 2, y + 66), "наведи камеру", font("segoepr.ttf", 46), ROSE_DARK, spacing=1, anchor="mm")
    d.polygon(heart_points(W / 2, y + 166, 30), fill=ROSE)
    spaced_text(d, (W / 2, H - 180), "твой котёнок", font("segoepr.ttf", 38), MUTED, spacing=1, anchor="mm")

    card.save(CARD_PNG, "PNG")
    card.save(CARD_PDF, "PDF", resolution=300)
    return OUT_PNG, CARD_PDF


def verify(path, expected):
    import cv2

    img = cv2.imdecode(np.fromfile(path, dtype=np.uint8), cv2.IMREAD_COLOR)
    data, pts, _ = cv2.QRCodeDetector().detectAndDecode(img)
    if data == expected and pts is not None:
        return "OK"
    if data:
        return f"другой текст: {data!r}"
    return "НЕ читается"


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "https://for-kristina.github.io/"
    png, pdf = make_assets(url)
    print("QR:", png)
    print("Карточка:", pdf)
    print("ссылка:", url)
    print("проверка PNG:", verify(png, url))
    print("проверка карточки:", verify(CARD_PNG, url))
