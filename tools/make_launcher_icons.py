# -*- coding: utf-8 -*-
"""Genera los iconos Android de Capacitor desde resources/icon.png.

Icono adaptativo correcto:
  - background: color liso oscuro (muestra del propio icono) a sangre completa.
  - foreground: el artwork centrado dentro de la zona segura (~62% del lienzo).
  - legacy ic_launcher(.round).png: artwork a sangre completa (launchers antiguos).
Además copia resources/icon-* a la carpeta resources/ de Capacitor.
"""
import os
from collections import Counter
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
SRC = os.path.join(ROOT, 'resources', 'icon.png')
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')

DENSITIES = {  # mipmap carpeta -> tamaño legacy px / foreground px (108dp)
    'ldpi': (36, 81), 'mdpi': (48, 108), 'hdpi': (72, 162),
    'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432),
}
SAFE = 0.62  # proporción del artwork dentro del lienzo adaptativo (zona segura ~66dp/108dp)

icon = Image.open(SRC).convert('RGBA')
bbox = icon.getbbox()  # recorta bordes transparentes
art = icon.crop(bbox)

# color de fondo: media de los píxeles oscuros del propio icono
px = icon.load()
rs = gs = bs = n = 0
for y in range(0, icon.height, 6):
    for x in range(0, icon.width, 6):
        r, g, b, a = px[x, y]
        if a > 200 and r + g + b < 300:
            rs += r; gs += g; bs += b; n += 1
bg_color = (rs // n, gs // n, bs // n) if n else (36, 22, 18)
# un poco más oscuro y desaturado para que el badge resalte
bg_color = tuple(max(0, int(c * 0.85)) for c in bg_color)
print('background:', '#%02x%02x%02x' % bg_color)


def scaled(img, size):
    """Escala manteniendo proporción (el lado mayor mide size)."""
    w, h = img.size
    s = min(size / w, size / h)
    return img.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)


def centered(img, canvas_px, content_px):
    """Escala img a content_px y la centra sobre un lienzo canvas_px×canvas_px."""
    r = scaled(img, content_px)
    canvas = Image.new('RGBA', (canvas_px, canvas_px), (0, 0, 0, 0))
    canvas.paste(r, ((canvas_px - r.width) // 2, (canvas_px - r.height) // 2), r)
    return canvas


for folder, (legacy_px, fg_px) in DENSITIES.items():
    d = os.path.join(RES, 'mipmap-' + folder)
    # background liso a sangre completa
    Image.new('RGBA', (fg_px, fg_px), bg_color + (255,)).save(
        os.path.join(d, 'ic_launcher_background.png'))
    # foreground: artwork centrado en la zona segura
    centered(art, fg_px, round(fg_px * SAFE)).save(os.path.join(d, 'ic_launcher_foreground.png'))
    # legacy: artwork a sangre completa (launchers sin soporte adaptativo)
    legacy = centered(art, legacy_px, legacy_px)
    legacy.save(os.path.join(d, 'ic_launcher.png'))
    legacy.save(os.path.join(d, 'ic_launcher_round.png'))
    print(folder, 'ok')

print('listo')