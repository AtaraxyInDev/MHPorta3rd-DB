# -*- coding: utf-8 -*-
"""Empaqueta los JSON en app/data.js (descripciones, tipo, árbol de armas, familias, niveles)."""
import csv, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
DATA = os.path.join(HERE, 'MHP3-ASS', 'Run', 'Data')

def load(name):
    return json.load(open(os.path.join(ROOT, name), encoding='utf-8'))

# tipo (0 ambos/1 espada/2 artillero), categoria y niveles de puntos desde skills.txt
tipo, cat, niveles = {}, {}, {}
for row in csv.reader(open(os.path.join(DATA, 'skills.txt'), encoding='utf-8-sig')):
    if not row or row[0].startswith('#') or len(row) < 5: continue
    en = row[2].strip()
    if not en: continue
    try: pts = int(row[4].strip())
    except ValueError: pts = 0
    if pts > 0:
        niveles.setdefault(en, set()).add(pts)
    if len(row) < 8: continue
    if en in tipo: continue
    try: tipo[en] = int(row[5].strip())
    except ValueError: tipo[en] = 0
    cat[en] = row[6].strip()

desc = json.load(open(os.path.join(HERE, 'skill_desc_es.json'), encoding='utf-8'))
habilidades = []
for h in load('habilidades.json')['habilidades']:
    en = h['nombre_en']
    d = desc.get(en, '')
    orient = False
    if isinstance(d, dict):
        orient = bool(d.get('orientativa'))
        d = d['t']
    e = dict(h)
    e['descripcion'] = d
    e['tipo'] = {0: 'ambos', 1: 'espadachín', 2: 'artillero'}.get(tipo.get(en, 0), 'ambos')
    e['categoria'] = {'Offensive': 'Ofensiva', 'Blademaster': 'Espadachín', 'Defensive': 'Defensiva',
                      'Resistance': 'Resistencia', 'Farming': 'Recolección',
                      'Bow/Gunner': 'Arco y ballestas', 'General': 'General'}.get(cat.get(en, ''), cat.get(en, ''))
    e['categoria_en'] = cat.get(en, '')
    e['niveles'] = sorted(niveles.get(en, []))
    if orient: e['orientativa'] = True
    habilidades.append(e)
faltan = [h['nombre_en'] for h in habilidades if not h['descripcion']]
if faltan: print('AVISO sin descripción:', faltan)

# ---------- familias de armaduras (serie + variante) ----------
def familia(nombre_en):
    n = nombre_en.strip()
    var = ''
    m = re.search(r'\s*\[(Ten|Chi)\]\s*$', n)
    if m:
        var = {'Ten': 'Cielo', 'Chi': 'Tierra'}[m.group(1)]
        n = n[:m.start()]
    if re.search(r'\s+S$', n):
        n = n[:-2]
        var = var or 'S'
    w = n.split()
    serie = ' '.join(w[:-1]) if len(w) > 1 else w[0]
    return serie, var

armaduras = {}
nfam = set()
for parte, lst in load('armaduras.json')['armaduras'].items():
    out = []
    for a in lst:
        b = dict(a)
        serie, var = familia(a['nombre_en'])
        b['familia'] = serie
        b['variante'] = var
        nfam.add(serie)
        out.append(b)
    armaduras[parte] = out
print('armaduras: familias =', len(nfam))

# ---------- árbol de mejora de armas (padre/hijos por nombre EN) ----------
norm = lambda s: s.strip().lower()
armas = load('armas.json')
n_raices = 0
for t, lista in armas['tipos'].items():
    by_es = {norm(a['nombre_es']): a['nombre_en'] for a in lista}
    hijo_de = {}
    for a in lista:
        for c in a.get('mejora_hacia', []):
            k = by_es.get(norm(c))
            if k: hijo_de[k] = a['nombre_en']
    for a in lista:
        ne = a['nombre_en']
        a['padre'] = hijo_de.get(ne)
    # hijos: inversa directa
    hijos_map = {}
    for a in lista:
        for c in a.get('mejora_hacia', []):
            k = by_es.get(norm(c))
            if k: hijos_map.setdefault(a['nombre_en'], []).append(k)
    for a in lista:
        a['hijos'] = sorted(hijos_map.get(a['nombre_en'], []))
        if a['padre'] is None: n_raices += 1
print('armas: raíces =', n_raices)

db = {
    'habilidades': habilidades,
    'armaduras': armaduras,
    'armas': armas,
    'joyas': load('joyas.json')['joyas'],
    'talismanes': load('talismanes.json')['talismanes'],
}
os.makedirs(os.path.join(ROOT, 'app'), exist_ok=True)
p = os.path.join(ROOT, 'app', 'data.js')
with open(p, 'w', encoding='utf-8') as f:
    f.write('window.DB = ')
    json.dump(db, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('data.js:', f'{os.path.getsize(p):,} bytes')