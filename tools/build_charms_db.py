# -*- coding: utf-8 -*-
"""Construye talismanes.json desde charms.js de mhp3db + habilidades ES del juego."""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
sys.path.insert(0, HERE)

# habilidades EN del juego (MHP3-ASS skills.txt) -> ES
import csv
DATA = os.path.join(HERE, 'MHP3-ASS', 'Run', 'Data')
ES = os.path.join(DATA, 'Languages', 'Español (Team Hunters 404)')
def read_lines(path):
    return [l.rstrip('\r\n') for l in open(path, encoding='utf-8-sig').read().splitlines() if l.strip() != '']

abilities = []
seen = set()
for row in csv.reader(open(os.path.join(DATA, 'skills.txt'), encoding='utf-8-sig')):
    if not row or row[0].startswith('#'): continue
    if len(row) > 2 and row[2].strip() and row[2] not in seen:
        seen.add(row[2])
        abilities.append({'en': row[2], 'order': int(row[7]) if len(row) > 7 and row[7].strip() else None})
es_lines = [l for l in read_lines(os.path.join(ES, 'skills.txt')) if not l.startswith('#')]
for ab in abilities:
    ab['es'] = es_lines[ab['order']] if ab['order'] is not None and ab['order'] < len(es_lines) else ab['en']

def norm(s):
    return re.sub(r'[^a-z0-9]', '', s.lower())

AB_NORM = {norm(ab['en']): ab for ab in abilities}

# alias nombre-sitio -> nombre habilidades del juego
ALIAS = {
    'Combo Plus': 'Combo Rate', 'Combo Rate': 'Combo Rate',
    'Normal Up': 'NormalS Up', 'Pierce Up': 'PierceS Up', 'Pellet Up': 'PelletS Up',
    'Normal S+': 'NormalSAdd', 'Pierce S+': 'PierceSAdd', 'Pellet S+': 'PelletSAdd',
    'Crag S+': 'Crag S Add', 'Clust S+': 'ClustS Add',
    'Poison C+': 'PoisonCAdd', 'Para C+': 'ParalyCAdd', 'Sleep C+': 'SleepCAdd',
    'Power C+': 'PowerCAdd',
    'Fire Atk': 'Fire Atk', 'Water Atk': 'Water Atk', 'Ice Atk': 'Ice Attack',
    'ThundrAtk': 'Thundr Atk', 'Dragon Atk': 'Dragon Atk',
    'Fire Res': 'Fire Res', 'Water Res': 'Water Res', 'ThunderRes': 'ThunderRes',
    'Ice Res': 'Ice Res', 'Dragon Res': 'Dragon Res',
    'Reload Spd': 'Reload Spd', 'Rec Speed': 'Rec Speed',
    'Mud/Snow': 'Mud/Snow', 'Spd Gather': 'HiSpdGathr',
    'Wide-Range': 'Wide Area', 'Anti-Theft': 'Anti-Theft',
    'Artillery': 'Gunnery', 'Sheathing': 'Sheathe', 'Tremor Res': 'Quake Res',
    'ElementAtk': 'Elemental', 'Exhaust C+': 'FatigeCAdd', 'Slice S+': 'CutterSAdd',
    'Blight Res': 'Blight Res', 'Bomb Boost': 'BombStrUp',
    'Stam Recov': 'Will Recov', 'Hearing': 'HearProtct',
    'Evade Dist': 'Evade Dist', 'Crit Draw': 'Crit Draw',
    'Constitutn': 'Constitutn', 'Rec Level': 'Rec Level',
    'Defense': 'Defense', 'Protection': 'Protection',
}

def lookup(name):
    if name in ALIAS: name = ALIAS[name]
    ab = AB_NORM.get(norm(name))
    return ab

charms = json.load(open(os.path.join(HERE, 'mhp3db_data', 'charms_parsed.json'), encoding='utf-8'))

CHARM_ES = {'Common Talisman': 'Amuleto Común', 'Queen Talisman': 'Amuleto Reina',
            'King Talisman': 'Amuleto Rey', 'Dragon Talisman': 'Amuleto Dragón'}

unmatched = set()
out = []
for i, c in enumerate(charms):
    def sk(field):
        v = c.get(field) or ''
        if not v: return None
        m = re.match(r'^(.*?)(-?\d+)$', v)
        if not m:
            unmatched.add(v); return {'texto': v}
        ab = lookup(m.group(1).strip())
        if ab is None:
            unmatched.add(m.group(1).strip())
            return {'nombre_en': m.group(1).strip(), 'puntos': int(m.group(2))}
        return {'nombre_es': ab['es'], 'nombre_en': ab['en'], 'puntos': int(m.group(2))}
    out.append({
        'id': i,
        'nombre_en': c['Charm Name'],
        'nombre_es': CHARM_ES.get(c['Charm Name'], c['Charm Name']),
        'tabla': int(c['Table No.']),
        'ranuras': int(c['Charm Slot']),
        'habilidad_1': sk('Skill 1'),
        'habilidad_2': sk('Skill 2'),
    })

if unmatched:
    print('AVISO skills sin traducir:', sorted(unmatched))
p = os.path.join(ROOT, 'talismanes.json')
json.dump({'game': 'Monster Hunter Portable 3rd (HD Ver., NPJB40001)',
           'source': 'mhp3db.github.io/charm-search', 'total': len(out), 'talismanes': out},
          open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('total talismanes:', len(out), '->', p, f'({os.path.getsize(p):,} bytes)')