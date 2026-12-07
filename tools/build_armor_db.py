# -*- coding: utf-8 -*-
"""Construye armor_database.json de MHP3rd desde datos de MHP3-ASS + strings del juego."""
import csv, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'MHP3-ASS', 'Run', 'Data')
ES = os.path.join(DATA, 'Languages', 'Español (Team Hunters 404)')
OUT_DIR = os.path.normpath(os.path.join(HERE, '..'))

def read_lines(path):
    return [l.rstrip('\r\n') for l in open(path, encoding='utf-8-sig').read().splitlines() if l.strip() != '']

# ---------- Skills ----------
# Habilidades en inglés: filas con columna ability no vacía, primer aparición = static_index
en_skill_rows = []
with open(os.path.join(DATA, 'skills.txt'), encoding='utf-8-sig') as f:
    for row in csv.reader(f):
        if not row or row[0].startswith('#'): continue
        en_skill_rows.append(row)

abilities = []          # dict(en, order) en orden de aparición
ability_by_name = {}
for row in en_skill_rows:
    if len(row) > 2 and row[2].strip():
        name = row[2].strip()
        if name not in ability_by_name:
            ability_by_name[name] = len(abilities)
            abilities.append({'en': name, 'order': int(row[7]) if len(row) > 7 and row[7].strip() else None})

# id canónico = enum documentado en Skill.cpp (bloque "/* Ability Ordering */")
import re
cpp = open(os.path.join(HERE, '..', 'tools', 'MHP3-ASS', 'Skill.cpp'), encoding='utf-8', errors='replace').read()
ENUM = {}
for m in re.finditer(r'^\s*(\d+)\s+([A-Za-z][A-Za-z0-9 /\-\.]*?)\s*$', cpp, re.M):
    ENUM[int(m.group(1))] = m.group(2).strip()
name_to_id = {en: aid for aid, en in ENUM.items()}
missing = []
for ab in abilities:
    en = ab['en']
    aid = name_to_id.get(en)
    if aid is None:
        norm = re.sub(r'[^a-z0-9]', '', en.lower())
        for k, v in name_to_id.items():
            if re.sub(r'[^a-z0-9]', '', k.lower()) == norm:
                aid = v; break
    if aid is None:
        missing.append(en)
        aid = -1
    ab['id'] = aid
if missing:
    print('AVISO habilidades sin id de enum:', missing)
SKILL_ID = {ab['en']: ab['id'] for ab in abilities}

N_AB = len(abilities)
# ES skills.txt: "#ordered" -> primeras N_AB líneas = nombres de habilidades por 'order'
es_skill_lines = read_lines(os.path.join(ES, 'skills.txt'))
es_skill_lines = [l for l in es_skill_lines if not l.startswith('#')]
assert len(es_skill_lines) >= N_AB, (len(es_skill_lines), N_AB)
for ab in abilities:
    ab['es'] = es_skill_lines[ab['order']] if ab['order'] is not None and ab['order'] < len(es_skill_lines) else ab['en']
SKILL_ES = {ab['en']: ab['es'] for ab in abilities}

# ---------- Materiales (components): EN index == ES index ----------
comp_en = read_lines(os.path.join(DATA, 'components.txt'))
comp_es = read_lines(os.path.join(ES, 'components.txt'))
assert len(comp_en) == len(comp_es), (len(comp_en), len(comp_es))
COMP = {en: es for en, es in zip(comp_en, comp_es)}

# ---------- Armaduras ----------
# strings del juego (main.bin) para nombres in-game exactos
sys.path.insert(0, HERE)
from strtab import StringTableFile
st = StringTableFile(os.path.join(HERE, '..', 'filetree', 'string_tables', 'main.bin'))
# tabla par = nombres: head=27, body=29, arms=31, waist=33, legs=35
GAME_TABLE = {'head': 27, 'body': 29, 'arms': 31, 'waist': 33, 'legs': 35}
TYPE = {'0': 'ambos', '1': 'espadachín', '2': 'artillero'}
GENDER = {'0': 'ambos', '1': 'masculino', '2': 'femenino'}

PARTS = [('head', 'cabeza'), ('body', 'pecho'), ('arms', 'brazos'), ('waist', 'cintura'), ('legs', 'piernas')]

db = {'game': 'Monster Hunter Portable 3rd (HD Ver., NPJB40001)',
      'source': 'MHP3-ASS (AthenaADP) + DATA.BIN string tables',
      'parts': {}}
total = 0
for part, part_es in PARTS:
    rows = list(csv.reader(open(os.path.join(DATA, f'{part}.txt'), encoding='utf-8-sig')))
    rows = [r for r in rows if r]
    header, rows = rows[0], rows[1:]
    es_names = read_lines(os.path.join(ES, f'{part}.txt'))
    game_names = st.tables[GAME_TABLE[part]]  # [0]='Nada Equipado', [i+1]=armadura i
    out = []
    for i, r in enumerate(rows):
        r = r + [''] * (33 - len(r))
        skills = []
        for k in range(5):
            sk, pt = r[15 + 2 * k].strip(), r[16 + 2 * k].strip()
            if sk:
                aid = SKILL_ID.get(sk)
                skills.append({
                    'id': aid,
                    'nombre_es': SKILL_ES.get(sk, sk),
                    'nombre_en': sk,
                    'puntos': int(pt) if pt else 0,
                })
        craft = []
        for k in range(4):
            m, q = r[25 + 2 * k].strip(), r[26 + 2 * k].strip()
            if m:
                craft.append({'material_es': COMP.get(m, m), 'material_en': m, 'cantidad': int(q) if q else 1})
        game_name = game_names[i + 1] if i + 1 < len(game_names) else None
        entry = {
            'id': i,
            'parte': part_es,
            'nombre_es': es_names[i] if i < len(es_names) else None,
            'nombre_en': r[0],
            'nombre_jp': r[1],
            'nombre_ingame_es': game_name,
            'genero': GENDER.get(r[2], r[2]),
            'tipo': TYPE.get(r[3], r[3]),
            'rareza': int(r[4]) if r[4].strip() else None,
            'ranuras': int(r[5]) if r[5].strip() else 0,
            'req_hr': int(r[6]) if r[6].strip() else None,
            'req_aldea': int(r[7]) if r[7].strip() else None,
            'defensa_base': int(r[8]) if r[8].strip() else None,
            'defensa_max': int(r[9]) if r[9].strip() else None,
            'resistencias': {
                'fuego': int(r[10]), 'agua': int(r[11]), 'hielo': int(r[12]),
                'trueno': int(r[13]), 'dragon': int(r[14]),
            },
            'habilidades': skills,
            'materiales': craft,
        }
        out.append(entry)
    total += len(out)
    db['parts'][part] = out
    print(f'{part}: {len(out)} armaduras | juego: {len(game_names)} entradas')

# ---------- Decoraciones (joyas) ----------
dec_rows = list(csv.reader(open(os.path.join(DATA, 'decorations.txt'), encoding='utf-8-sig')))
dec_rows = [r for r in dec_rows if r and not r[0].startswith('#')]
dec_es = read_lines(os.path.join(ES, 'decorations.txt'))
decoraciones = []
for i, r in enumerate(dec_rows):
    r = r + [''] * (26 - len(r))
    skills = []
    for k in range(2):
        sk, pt = r[6 + 2 * k].strip(), r[7 + 2 * k].strip()
        if sk:
            skills.append({'id': SKILL_ID.get(sk), 'nombre_es': SKILL_ES.get(sk, sk), 'nombre_en': sk, 'puntos': int(pt) if pt else 0})
    mats = []
    for k in range(8):
        m, q = r[10 + 2 * k].strip(), r[11 + 2 * k].strip()
        if m:
            mats.append({'material_es': COMP.get(m, m), 'material_en': m, 'cantidad': int(q) if q else 1})
    decoraciones.append({
        'id': i,
        'nombre_es': dec_es[i] if i < len(dec_es) else None,
        'nombre_en': r[0],
        'nombre_jp': r[1],
        'rareza': int(r[2]) if r[2].strip() else None,
        'ranuras': int(r[3]) if r[3].strip() else 0,
        'req_hr': int(r[4]) if r[4].strip() else None,
        'req_7estrellas': int(r[5]) if r[5].strip() else None,
        'habilidades': skills,
        'materiales': mats,
    })
db['decoraciones'] = decoraciones
print('decoraciones:', len(decoraciones), '| es:', len(dec_es))

db['habilidades_index'] = sorted([{'id': ab['id'], 'nombre_es': ab['es'], 'nombre_en': ab['en']} for ab in abilities], key=lambda x: x['id'])
db['total_armaduras'] = total

def save(name, obj):
    p = os.path.join(OUT_DIR, name)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    print(' ->', p, f'({os.path.getsize(p):,} bytes)')

save('armaduras.json', {'game': db['game'], 'total': total, 'armaduras': db['parts']})
save('joyas.json', {'game': db['game'], 'total': len(decoraciones), 'joyas': decoraciones})
save('habilidades.json', {'game': db['game'], 'total': len(db['habilidades_index']), 'habilidades': db['habilidades_index']})
print('TOTAL armaduras:', total)