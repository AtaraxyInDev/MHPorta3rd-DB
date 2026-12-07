# -*- coding: utf-8 -*-
"""Construye armas.json desde datos de mhp3db.github.io + nombres ES del juego (main.bin)."""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
sys.path.insert(0, HERE)
from strtab import StringTableFile

# materiales EN->ES
def read_lines(path):
    return [l.rstrip('\r\n') for l in open(path, encoding='utf-8-sig').read().splitlines() if l.strip() != '']
DATA = os.path.join(HERE, 'MHP3-ASS', 'Run', 'Data')
ES = os.path.join(DATA, 'Languages', 'Español (Team Hunters 404)')
COMP = dict(zip(read_lines(os.path.join(DATA, 'components.txt')),
                read_lines(os.path.join(ES, 'components.txt'))))

st = StringTableFile(os.path.join(ROOT, 'filetree', 'string_tables', 'main.bin'))
db = json.load(open(os.path.join(HERE, 'mhp3db_data', 'parsed.json'), encoding='utf-8'))

# tipo -> (tabla nombre ES, nombre español del tipo)
TYPES = [
    ('GS', 3, 'gran espada'), ('SnS', 5, 'espada y escudo'), ('Hammer', 7, 'martillo'),
    ('Lance', 9, 'lanza'), ('HBG', 11, 'ballesta pesada'), ('LBG', 13, 'ballesta ligera'),
    ('LS', 15, 'espada larga'), ('SA', 17, 'hacha y espada'), ('GL', 19, 'lanza cargada'),
    ('Bow', 21, 'arco'), ('DB', 23, 'doble hoja'), ('HH', 25, 'cuerno musical'),
]

ES_KEYS = {'Craft': 'creacion', 'Upgrade': 'mejora', 'UpgradesTo': 'mejora_hacia',
           'Sharpness': 'afilado', 'Affinity': 'afinidad', 'Attack': 'ataque',
           'Rarity': 'rareza', 'Slots': 'ranuras', 'Special': 'especial',
           'Ammo': 'municiones', 'Reload': 'recarga', 'Recoil': 'retroceso',
           'Drift': 'desvio', 'Arc Shot': 'disparo_arco', 'Charge': 'cargas',
           'Coatings': 'recubrimientos', 'Rapid Fire': 'fuego_rapido',
           'Crouch Fire': 'disparo_agachado', 'Defense': 'defensa',
           'Shelling': 'granadas', 'Phial': 'frasco', 'Notes': 'notas_hora',
           'Notes2': 'notas'}

def translate_mats(d):
    out = {}
    for k, v in d.items():
        if k == 'z':
            out['zenny'] = v
        else:
            out[COMP.get(k, k)] = v
    return out

out = {'game': 'Monster Hunter Portable 3rd (HD Ver., NPJB40001)',
       'source': 'mhp3db.github.io + DATA.BIN string tables', 'tipos': {}}
total = 0
for typ, tabla, nombre_es in TYPES:
    game_names = st.tables[tabla][1:]          # sin "Nada Equipado"
    weapons = db[typ]
    keys = list(weapons.keys())
    assert len(game_names) == len(keys), (typ, len(game_names), len(keys))
    lst = []
    for i, name in enumerate(keys):
        w = weapons[name]
        entry = {'id': i, 'nombre_en': name, 'nombre_es': game_names[i]}
        for k, v in w.items():
            ek = ES_KEYS.get(k, k)
            if k in ('Craft', 'Upgrade'):
                entry[ek] = translate_mats(v)
            elif k == 'UpgradesTo':
                entry[ek] = [next((game_names[j] for j, n2 in enumerate(keys) if n2 == u), u) for u in v]
            else:
                entry[ek] = v
        lst.append(entry)
    out['tipos'][nombre_es] = lst
    total += len(lst)
    print(f'{nombre_es}: {len(lst)}')

out['total_armas'] = total
p = os.path.join(ROOT, 'armas.json')
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('TOTAL:', total, '->', p, f'({os.path.getsize(p):,} bytes)')