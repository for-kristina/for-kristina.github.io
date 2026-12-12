"""QR для записки: короткая ссылка, крупные модули, без декора — чтобы обвести с экрана."""
import os
import qrcode
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://is.gd/clxb5L"
OUT = os.path.join(ROOT, "assets", "qr", "note-qr.png")
GRID = os.path.join(ROOT, "assets", "qr", "note-qr-grid.png")

qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=4, box_size=40)
qr.add_data(URL)
qr.make(fit=True)
img = qr.make_image(fill_color="black", back_color="white").convert("RGB")
img.save(OUT)
print("QR:", OUT, img.size, "modules:", len(qr.get_matrix()) - 8)

# версия с сеткой — чтобы рисовать на миллиметровке
m = qr.get_matrix()
n = len(m) - 8  # без quiet zone
cell = 40
margin = 3 * cell
size = n * cell + margin * 2
grid = Image.new("RGB", (size, size), "white")
d = ImageDraw.Draw(grid)
for y in range(n):
    for x in range(n):
        if m[y + 4][x + 4]:
            x0 = margin + x * cell
            y0 = margin + y * cell
            d.rectangle((x0, y0, x0 + cell - 1, y0 + cell - 1), fill="black")
for i in range(n + 1):
    p = margin + i * cell
    d.line((margin, p, margin + n * cell, p), fill=(210, 210, 210), width=1)
    d.line((p, margin, p, margin + n * cell), fill=(210, 210, 210), width=1)
grid.save(GRID)
print("Grid:", GRID, grid.size, "modules:", n)
