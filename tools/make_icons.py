# -*- coding: utf-8 -*-
"""Extrae los SVG de la leyenda de elementos y genera app/icons.js (window.ELEM_ICONS)."""
import re, json, io, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'monster_hunter_leyenda_fiel.svg.html')
OUT = os.path.join(ROOT, 'app', 'icons.js')

ES2EN = {'Fuego': 'Fire', 'Agua': 'Water', 'Trueno': 'Thunder', 'Hielo': 'Ice',
         'Dragón': 'Dragon', 'Parálisis': 'Paralyze', 'Veneno': 'Poison', 'Sueño': 'Sleep'}

html = io.open(SRC, encoding='utf-8').read()
cells = re.findall(r'<svg class="icon" viewBox="0 0 48 48"[^>]*aria-label="([^"]+)"[^>]*>(.*?)</svg>', html, re.S)
out = {}
for label, inner in cells:
    en = ES2EN.get(label.strip())
    if not en:
        continue
    svg = ('<svg class="ei" viewBox="0 0 48 48" role="img" aria-label="%s">%s</svg>'
           % (label.strip(), inner.strip()))
    out[en] = svg

assert len(out) == 8, out.keys()
with io.open(OUT, 'w', encoding='utf-8') as f:
    f.write('// Generado por tools/make_icons.py a partir de monster_hunter_leyenda_fiel.svg.html\n')
    f.write('window.ELEM_ICONS = ')
    f.write(json.dumps(out, ensure_ascii=False, indent=1))
    f.write(';\n')
print('ok', sorted(out))