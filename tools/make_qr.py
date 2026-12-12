"""
Генератор: QR-открытка с сердцем + картинка-превью для Telegram.

Запуск (из папки heart-site):
    py tools/make_qr.py https://username.github.io/for-her/

Без ссылки сделает заглушку. Результат:
    assets/qr/heart-qr.png
    assets/og.jpg
"""

import math
import os
import random
import sys

import qrcode
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QR_OUT = os.path.join(ROOT, "assets", "qr", "heart-qr.png")
PRINT_PNG = os.path.join(ROOT, "assets", "qr", "card-a6.png")
PRINT_PDF = os.path.join(ROOT, "assets", "qr", "card-a6.pdf")
OG_OUT = os.path.join(ROOT, "assets", "og.jpg")

CREAM = (251, 243, 231)
PLATE = (255, 253, 248)
ROSE = (201, 85, 106)
ROSE_DARK = (140, 55, 70)
MUTED = (165, 132, 118)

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


def heart_outline(cx, cy, size, count=240):
    pts = []
    for i in range(count):
        t = 2 * math.pi * i / count
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * size / 17, cy + y * size / 17))
    return pts


def heart_cloud(cx, cy, size, count=900, seed=3):
    rnd = random.Random(seed)
    pts = []
    while len(pts) < count:
        x = rnd.uniform(-1.3, 1.3)
        y = rnd.uniform(-1.35, 1.25)
        a = x * x + y * y - 1
        if a * a * a - x * x * y * y * y > 0:
            continue
        pts.append((cx + x * size, cy - y * size, rnd.random()))
    return pts


def draw_print_card(url):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0)
    qr.add_data(url)
    qr.make(fit=True)
    matrix = qr.get_matrix()
    n = len(matrix)

    # A6 при 300 dpi
    W, H = 1240, 1748
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)

    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse((60, 160, W - 60, H - 200), fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    img = Image.composite(Image.new("RGB", (W, H), (255, 250, 242)), img, glow)
    d = ImageDraw.Draw(img)

    spaced_text(d, (W / 2, 150), "ДЛЯ КРИСТИНЫ", font("segoeuil.ttf", 24), MUTED, spacing=11, anchor="mm")

    plate = 900
    px, py = (W - plate) // 2, 300
    d.rounded_rectangle((px, py, px + plate, py + plate), radius=58, fill=PLATE)

    quiet = 4
    cell = plate / (n + quiet * 2)
    ox = px + quiet * cell
    oy = py + quiet * cell

    finders = {(0, 0), (n - 7, 0), (0, n - 7)}
    skip = set()
    for fx, fy in finders:
        for yy in range(fy, fy + 7):
            for xx in range(fx, fx + 7):
                skip.add((xx, yy))

    logo = 7
    lx0 = (n - logo) // 2
    ly0 = (n - logo) // 2
    for yy in range(ly0, ly0 + logo):
        for xx in range(lx0, lx0 + logo):
            skip.add((xx, yy))

    for y in range(n):
        for x in range(n):
            if (x, y) in skip or not matrix[y][x]:
                continue
            x0 = ox + x * cell
            y0 = oy + y * cell
            d.rounded_rectangle((x0, y0, x0 + cell - 0.5, y0 + cell - 0.5), radius=cell * 0.3, fill=ROSE)

    for fx, fy in finders:
        for yy in range(fy, fy + 7):
            for xx in range(fx, fx + 7):
                if not matrix[yy][xx]:
                    continue
                x0 = ox + xx * cell
                y0 = oy + yy * cell
                d.rectangle((x0, y0, x0 + cell, y0 + cell), fill=ROSE)

    hx = ox + (lx0 + logo / 2) * cell
    hy = oy + (ly0 + logo / 2) * cell
    d.polygon(heart_outline(hx, hy + cell * 0.35, cell * logo * 0.95), fill=ROSE)

    spaced_text(d, (W / 2, py + plate + 70), "наведи камеру", font("segoepr.ttf", 46), ROSE_DARK, spacing=1, anchor="mm")
    d.polygon(heart_outline(W / 2, py + plate + 170, 30), fill=ROSE)

    spaced_text(d, (W / 2, H - 190), "твой котёнок", font("segoepr.ttf", 38), MUTED, spacing=1, anchor="mm")

    os.makedirs(os.path.dirname(QR_OUT), exist_ok=True)
    img.save(PRINT_PNG, "PNG")
    img.save(PRINT_PDF, "PDF", resolution=300)
    return PRINT_PDF


def draw_qr_card(url):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0)
    qr.add_data(url)
    qr.make(fit=True)
    matrix = qr.get_matrix()
    n = len(matrix)

    W, H = 1080, 1240
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)

    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse((W / 2 - 460, 210, W / 2 + 460, 1130), fill=60)
    glow = glow.filter(ImageFilter.GaussianBlur(140))
    img = Image.composite(Image.new("RGB", (W, H), (255, 250, 242)), img, glow)
    d = ImageDraw.Draw(img)

    spaced_text(d, (W / 2, 118), "ДЛЯ КРИСТИНЫ", font("segoeuil.ttf", 26), MUTED, spacing=12, anchor="mm")

    plate = 800
    px, py = (W - plate) // 2, 200
    d.rounded_rectangle((px, py, px + plate, py + plate), radius=54, fill=PLATE)

    quiet = 4
    cell = plate / (n + quiet * 2)
    ox = px + quiet * cell
    oy = py + quiet * cell
    radius = cell * 0.3

    finders = {(0, 0), (n - 7, 0), (0, n - 7)}
    skip = set()
    for fx, fy in finders:
        for yy in range(fy, fy + 7):
            for xx in range(fx, fx + 7):
                skip.add((xx, yy))

    # сердце-логотип в центре (исправление ошибок H это переживает)
    logo = 7
    lx0 = (n - logo) // 2
    ly0 = (n - logo) // 2
    for yy in range(ly0, ly0 + logo):
        for xx in range(lx0, lx0 + logo):
            skip.add((xx, yy))

    for y in range(n):
        for x in range(n):
            if (x, y) in skip or not matrix[y][x]:
                continue
            x0 = ox + x * cell
            y0 = oy + y * cell
            d.rounded_rectangle(
                (x0, y0, x0 + cell - 0.5, y0 + cell - 0.5), radius=radius, fill=ROSE
            )

    # «глаза» поиска — обычные квадраты, так QR читается надёжнее
    for fx, fy in finders:
        for yy in range(fy, fy + 7):
            for xx in range(fx, fx + 7):
                if not matrix[yy][xx]:
                    continue
                x0 = ox + xx * cell
                y0 = oy + yy * cell
                d.rectangle((x0, y0, x0 + cell, y0 + cell), fill=ROSE)

    hx = ox + (lx0 + logo / 2) * cell
    hy = oy + (ly0 + logo / 2) * cell
    d.polygon(heart_outline(hx, hy + cell * 0.35, cell * logo * 0.95), fill=ROSE)

    spaced_text(
        d,
        (W / 2, py + plate + 54),
        "наведи камеру",
        font("segoepr.ttf", 42),
        ROSE_DARK,
        spacing=1,
        anchor="mm",
    )

    d.polygon(heart_outline(W / 2, py + plate + 152, 27), fill=ROSE)

    os.makedirs(os.path.dirname(QR_OUT), exist_ok=True)
    img.save(QR_OUT, "PNG")
    return QR_OUT, url


def draw_og():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), (11, 9, 16))

    glow = Image.new("RGB", (W, H), (11, 9, 16))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((W / 2 - 340, -170, W / 2 + 340, 420), fill=(62, 28, 42))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    img = Image.blend(img, glow, 0.95)
    d = ImageDraw.Draw(img)

    for x, y, k in heart_cloud(600, 268, 150, 950):
        r = 1.1 + k * 1.8
        if k > 0.78:
            color = (244, 199, 207)
        elif k > 0.4:
            color = (224, 112, 132)
        else:
            color = (196, 96, 116)
        d.ellipse((x - r, y - r, x + r, y + r), fill=color)

    d.text((600, 468), "Кристине", font=font("georgia.ttf", 60), fill=(251, 244, 236), anchor="mm")
    spaced_text(
        d,
        (600, 522),
        "мне есть что сказать",
        font("segoeuil.ttf", 21),
        (231, 154, 166),
        spacing=6,
        anchor="mm",
    )

    img.save(OG_OUT, "JPEG", quality=90)
    return OG_OUT


def verify(path, expected):
    try:
        import cv2
        import numpy as np
    except ImportError:
        return "opencv/numpy нет, проверка пропущена"

    img = cv2.imdecode(np.fromfile(path, dtype=np.uint8), cv2.IMREAD_COLOR)
    data, points, _ = cv2.QRCodeDetector().detectAndDecode(img)
    if points is not None and data == expected:
        return "QR читается: OK"
    if data:
        return "QR читается, но текст другой: %r" % data
    return "QR НЕ прочитался"


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "https://example.com/"
    qr_path, encoded = draw_qr_card(url)
    card_path = draw_print_card(url)
    og_path = draw_og()
    print("QR:", qr_path)
    print("Карточка A6:", card_path)
    print("OG:", og_path)
    print("зашита ссылка:", encoded)
    print(verify(qr_path, encoded))
    print(verify(PRINT_PNG, encoded))
