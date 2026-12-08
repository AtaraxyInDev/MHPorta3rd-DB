# -*- coding: utf-8 -*-
"""Construye app/i18n.js: diccionarios ES/EN de interfaz, materiales, municiones,
recubrimientos, disparos, recarga/retroceso, partes, tipos de arma, familias y
descripciones EN de habilidades (mhgu.db)."""
import json, os, re, sqlite3, collections

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
DATA = os.path.join(HERE, 'MHP3-ASS', 'Run', 'Data')
ES = os.path.join(DATA, 'Languages', 'Español (Team Hunters 404)')

def rl(p):
    return [l.rstrip('\r\n') for l in open(p, encoding='utf-8-sig').read().splitlines() if l.strip() != '']

def out(d):
    return json.dumps(d, ensure_ascii=False, indent=1)

# ---------------- UI ----------------
UI = {
 'es': {
  'title': 'Base de datos MHP3rd',
  'title_a': 'Base de datos', 'title_b': 'MHP3rd',
  'tag': 'Monster Hunter Portable 3rd — en español',
  'tab_weapons': 'Armas', 'tab_armors': 'Armaduras', 'tab_jewels': 'Joyas',
  'tab_charms': 'Talismanes', 'tab_skills': 'Habilidades',
  'search': 'Buscar nombre…', 'any_skill': 'Cualquier habilidad',
  'type_part': '— Tipo/parte —', 'type': '— Tipo —',
  'points': 'Puntos ≥ …', 'slots': 'Ranuras ≥ …', 'rarity': 'Rareza ≥ …',
  'sort': '— Ordenar por —', 'hi_first': 'mayor primero', 'lo_first': 'menor primero',
  'choose_skill_first': 'Elige una habilidad primero',
  'no_results': 'No hay resultados con estos filtros.', 'more': 'Mostrar más',
  'close': 'Cerrar', 'results': 'resultados', 'weapon': 'arma', 'weapons': 'armas',
  'pieces': 'piezas', 'def': 'Def', 'blademaster': 'Solo espadachín',
  'def_sum': 'Suma de defensa base / mejorada al máximo de las piezas del set',
  'collapse_all': 'Colapsar todo', 'expand_all': 'Expandir todo',
  'foot_note': 'Base de datos no oficial de fans · Sin afiliación con Capcom',
  'foot_src': 'Fuentes:',
  'loading': 'Cargando base de datos…',
  'gunner_only': 'Solo artillero', 'master_gunner': 'Maestro + artillero',
  'espadachin': 'Espadachín', 'artillero': 'Artillero',
  'stats': 'Estadísticas', 'sharp': 'Afilado', 'create': 'Creación', 'upgrade': 'Mejora',
  'tree': 'Árbol de mejora', 'shoot': 'Disparo', 'defense': 'Defensa',
  'res': 'Resistencias', 'set_res': 'Resistencias del set',
  'skills_piece': 'Habilidades de esta pieza', 'skills': 'Habilidades', 'materials': 'Materiales',
  'set': 'Set', 'rarity_lbl': 'Rareza', 'attack': 'Ataque', 'affinity': 'Afinidad',
  'slots_lbl': 'Ranuras', 'special': 'Especial', 'price': 'Precio', 'base_max': 'Base / Máxima',
  'gender': 'Género', 'style': 'Estilo', 'req_hr': 'Req. rango HR', 'req_vill': 'Req. aldeano',
  'ingame': 'En el juego:', 'cannot_create': 'No se puede crear.',
  'alt_upgrades': 'Mejoras alternativas desde',
  'reload': 'Recarga', 'recoil': 'Retroceso', 'drift': 'Desvío', 'defense_lbl': 'Defensa',
  'grenades': 'Granadas', 'phial': 'Frasco', 'hour_notes': 'Notas de hora',
  'ammo': 'Munición', 'rapid': 'Fuego rápido', 'coatings': 'Recubrimientos',
  'shot_type': 'Tipo de disparo', 'rec': 'Rec.', 'retro': 'Retro.',
  'cargas': 'Cargas',
  'res_to': 'Resistencia al', 'total_points': 'Total de puntos',
  'version_s': 'versión S', 'table': 'Tabla', 'skill1': 'Habilidad 1', 'skill2': 'Habilidad 2',
  'lang_btn': 'EN', 'lang_title': 'Cambiar idioma / Switch language',
  'male': 'Masculino', 'female': 'Femenino', 'both': 'Ambos',
  'charm': 'Amuleto', 'slots_ab': 'Ran.', 'yes': 'sí', 'no': 'no', 'only': 'solo ',
  'where': '¿Dónde consigo esta habilidad?', 'activates': 'Se activa con', 'points_b': 'puntos',
  'skill_act': 'Habilidades act.',
  'levels': 'niveles', 'orient': 'Descripción orientativa (no hay texto oficial en el juego).',
  'recruit_table': 'Tabla de recluta', 'all_parts': '— Todas las partes —',
  'all_tables': '— Todas las tablas —', 'jewels_only': '— Joyas —', 'skills_only': '— Habilidades —',
  'no_equip_skill': 'Ningún equipo da esta habilidad', 'pts': 'pts',
  'props': 'Propiedades', 'req7': 'Req. ★7', 'view_charms': 'Ver talismanes con esta habilidad →',
  'charms': 'talismanes', 'table_hdr': 'Tabla', 'base': 'Base',
 },
 'en': {
  'title': 'MHP3rd Database',
  'title_a': 'MHP3rd', 'title_b': 'Database',
  'tag': 'Monster Hunter Portable 3rd — in English',
  'tab_weapons': 'Weapons', 'tab_armors': 'Armors', 'tab_jewels': 'Jewelry',
  'tab_charms': 'Charms', 'tab_skills': 'Skills',
  'search': 'Search name…', 'any_skill': 'Any skill',
  'type_part': '— Type/part —', 'type': '— Type —',
  'points': 'Points ≥ …', 'slots': 'Slots ≥ …', 'rarity': 'Rarity ≥ …',
  'sort': '— Sort by —', 'hi_first': 'highest first', 'lo_first': 'lowest first',
  'choose_skill_first': 'Choose a skill first',
  'no_results': 'No results with these filters.', 'more': 'Show more',
  'close': 'Close', 'results': 'results', 'weapon': 'weapon', 'weapons': 'weapons',
  'pieces': 'pieces', 'def': 'Def', 'blademaster': 'Blademaster only',
  'def_sum': 'Sum of base / max-upgraded defense of the set pieces',
  'collapse_all': 'Collapse all', 'expand_all': 'Expand all',
  'foot_note': 'Unofficial fan database · Not affiliated with Capcom',
  'foot_src': 'Sources:',
  'loading': 'Loading database…',
  'gunner_only': 'Gunner only', 'master_gunner': 'Master + gunner',
  'espadachin': 'Blademaster', 'artillero': 'Gunner',
  'stats': 'Stats', 'sharp': 'Sharpness', 'create': 'Creation', 'upgrade': 'Upgrade',
  'tree': 'Upgrade tree', 'shoot': 'Shooting', 'defense': 'Defense',
  'res': 'Resistances', 'set_res': 'Set resistances',
  'skills_piece': 'Skills of this piece', 'skills': 'Skills', 'materials': 'Materials',
  'set': 'Set', 'rarity_lbl': 'Rarity', 'attack': 'Attack', 'affinity': 'Affinity',
  'slots_lbl': 'Slots', 'special': 'Special', 'price': 'Price', 'base_max': 'Base / Max',
  'gender': 'Gender', 'style': 'Style', 'req_hr': 'HR req.', 'req_vill': 'Village req.',
  'ingame': 'In game:', 'cannot_create': 'Cannot be created.',
  'alt_upgrades': 'Alternative upgrades from',
  'reload': 'Reload', 'recoil': 'Recoil', 'drift': 'Deviation', 'defense_lbl': 'Defense',
  'grenades': 'Shelling', 'phial': 'Phial', 'hour_notes': 'Power hour notes',
  'ammo': 'Ammo', 'rapid': 'Rapid fire', 'coatings': 'Coatings',
  'shot_type': 'Shot type', 'rec': 'Rec.', 'retro': 'Rec.',
  'cargas': 'Charges',
  'res_to': 'Resistance to', 'total_points': 'Total points',
  'version_s': 'S version', 'table': 'Table', 'skill1': 'Skill 1', 'skill2': 'Skill 2',
  'lang_btn': 'ES', 'lang_title': 'Switch language / Cambiar idioma',
  'male': 'Male', 'female': 'Female', 'both': 'Both',
  'charm': 'Charm', 'slots_ab': 'Slt.', 'yes': 'yes', 'no': 'no', 'only': 'only ',
  'where': 'Where can I get this skill?', 'activates': 'Activates at', 'points_b': 'points',
  'skill_act': 'Active skills',
  'levels': 'levels', 'orient': 'Approximate description (no official text in the game).',
  'recruit_table': 'Recruitment table', 'all_parts': '— All parts —',
  'all_tables': '— All tables —', 'jewels_only': '— Jewelry —', 'skills_only': '— Skills —',
  'no_equip_skill': 'No equipment grants this skill', 'pts': 'pts',
  'props': 'Properties', 'req7': 'Req. ★7', 'view_charms': 'View charms with this skill →',
  'charms': 'charms', 'table_hdr': 'Table', 'base': 'Base',
 },
}

# ---------------- materiales ----------------
comp = dict(zip(rl(os.path.join(DATA, 'components.txt')),
                rl(os.path.join(ES, 'components.txt'))))
arm = json.load(open(os.path.join(ROOT, 'armaduras.json'), encoding='utf-8'))['armaduras']
pairs = {}
for lst in arm.values():
    for a in lst:
        for m in a.get('materiales', []):
            pairs.setdefault(m['material_en'], m['material_es'])

PART = {  # parte EN -> parte ES (estilo MHP3: «Escama Nargacuga»)
 'Shell': 'Concha', 'Shl': 'Concha', 'Hide': 'Piel', 'Pelt': 'Pelo', 'Claw': 'Garra',
 'Clw': 'Garra', 'Scale': 'Escama', 'Scl': 'Escama', 'Sac': 'Bolsa', 'Tail': 'Cola',
 'Fang': 'Colmillo', 'Bone': 'Hueso', 'Ore': 'Mineral', 'Horn': 'Cuerno',
 'Carapace': 'Caparazón', 'Carapce': 'Caparazón', 'Cpc': 'Caparazón', 'Jewel': 'Joya',
 'Fin': 'Aleta', 'Wing': 'Ala', 'Stone': 'Piedra', 'Scute': 'Placa', 'Talon': 'Garra',
 'Webbing': 'Membrana', 'Ridge': 'Dorso', 'Scalp': 'Cabra', 'Razor': 'Filo',
 'Gem': 'Gema', 'Plate': 'Placa', 'Tailbone': 'Cóccix', 'Marrow': 'Médula',
 'Medulla': 'Médula', 'Fluid': 'Fluido', 'Wart': 'Verruga', 'Maw': 'Mandíbula',
 'Stomach': 'Estómago', 'Brain': 'Cerebro', 'Eye': 'Ojo', 'Ear': 'Oído', 'Fin+': 'Aleta',
 'Cera': 'Cera', 'Wool': 'Lana', 'Mane': 'Crin', 'Sucker': 'Ventosa', 'Spine': 'Espina',
 'Shard': 'Esquirla', 'Med': 'Médula', 'Coma': 'Coma', 'Toxin': 'Toxina',
}
MANUAL = {
 'Whetfish': 'Pez amolador', 'Monster Fluid': 'Fluido monstruo', 'Monster Keenbone': 'Hueso monstruo',
 'Monster Hardbone': 'Hueso duro monstruo', 'Monster Bone': 'Hueso monstruo',
 'Bird Wyvern Fang': 'Colmillo wyvern ave', 'Wyvern Claw': 'Garra wyvern',
 'Wyvern Gem': 'Gema wyvern', 'Avian Finebone': 'Hueso fino ave',
 'Firestone Ore': 'Mineral piedra fuego', 'Machalite Ore': 'Mineral machalita',
 'Carbalite Ore': 'Mineral carbalita', 'Dragonite Ore': 'Mineral dragonita',
 'Bealita Ore': 'Mineral bealita', 'Isisium Ore': 'Mineral isisium',
 'Fucium Ore': 'Mineral fucium', 'Gracium Ore': 'Mineral gracium',
 'Lava Nugget': 'Pepita de lava', 'Light Crystal': 'Cristal ligero',
 'Earth Crystal': 'Cristal tierra', 'Ice Crystal': 'Cristal hielo',
 'Medsheal': 'Baya curativa', 'Godbug': 'Bicho divino',
 # restantes EN de armas (traducción manual)
 'Agnaktor Beak': 'Pico Agnaktor', 'Amatsu Pleura': 'Pleura Amatsu',
 'Amber Tusks': 'Colmillos ámbar', 'Amber Tusks+': 'Colmillos ámbar+',
 'Arzuros Brace': 'Brazales Arzuros', 'Arzuros Brace+': 'Brazales Arzuros+',
 'Azure Dragongem': 'Gema dragón azul', 'Bindshroom': 'Hongo atadura',
 'Blossom Cricket': 'Grillo de flor', 'Blue Cutthroat': 'Garganta azul',
 'Burst Arowana': 'Arowana saltarina', 'Butterfly Beetle': 'Escarabajo mariposa',
 'Brkn Skypiercer': 'Perforacielos roto', 'Champion Proof': 'Prueba de campeón',
 'Commendation+': 'Recomendación+', 'Dengeki Ticket': 'Ticket dengeki',
 'Dengeki+ Ticket': 'Ticket dengeki+', 'Deviljho Saliva': 'Saliva Deviljho',
 'Diablos Tailcase': 'Vaina cola Diablos', 'Divine Dragongem': 'Gema dragón divina',
 'Dragon Toadstool': 'Hongo dragón', 'Dragonbone Relic': 'Reliquia de hueso dragón',
 'Duram Mossplate': 'Placa musgo Duram', 'Duram Sacrum': 'Sacro Duram',
 'Duram Tailcase': 'Vaina cola Duram', 'Duram Tailcase+': 'Vaina cola Duram+',
 'Duramboros Hump': 'Joroba Duramboros', 'Earth Dragongem': 'Gema dragón tierra',
 'ElderDragonBlood': 'Sangre de dragón anciano', 'Frozen Glob': 'Esfera helada',
 'Fulgurbug': 'Bicho trueno', 'Gargwa Feather': 'Pluma Gargwa',
 'Grim Venom Gland': 'Glándula de veneno cruel', 'Hard Mossplate': 'Placa musgo dura',
 'Humspun Conch': 'Concha hilada', 'Immature Sponge': 'Esponja inmadura',
 'Incomplete Plans': 'Planos incompletos', 'Indigo Tusks+': 'Colmillos índigo+',
 "King's Beak": 'Pico de King', "King's Crest": 'Cresta de King', "King's Frill": 'Collarín de King',
 'Magazine Ticket': 'Ticket revista', 'Monster Bone L': 'Hueso monstruo L',
 'Monster Bone M': 'Hueso monstruo M', 'Monster Bone S': 'Hueso monstruo S',
 'Narga Tailspike': 'Púa de cola Narga', 'Negima! Contract': 'Contrato Negima!',
 'Pirate J Ticket': 'Ticket pirata J', 'Popfish': 'Pez pop', 'Qurupeco Feather': 'Pluma Qurupeco',
 'Rath Gleem': 'Brillo Rath', 'Rugged Pleura': 'Pleura rústica',
 'Scalding Pleura': 'Pleura ardiente', 'Scalding Pleura+': 'Pleura ardiente+',
 'Sharqskin': 'Piel de sharq', 'Silex': 'Sílex', 'Skypiercer': 'Perforacielos',
 'Small Goldenfish': 'Pez dorado pequeño', 'Stoutbone': 'Hueso robusto',
 'Strange Beak': 'Pico extraño', 'Sword Codex': 'Códice de espada',
 'Longsword Codex': 'Códice de espada larga', 'Bowgun Codex': 'Códice de ballesta',
 'Swordmaster Book': 'Libro del maestro espada', 'Treasure J Tckt': 'Ticket tesoro J',
 'Vivid Feather': 'Pluma vívida', 'Voltstone': 'Piedra voltaica', 'Wanchovy': 'Anchoa',
 'Wonderful Beak': 'Pico maravilloso', 'Zin Electrofur': 'Pelaje eléctrico Zin',
 'Zin Electrofur+': 'Pelaje eléctrico Zin+', 'Zinogre Jasper': 'Jaspe Zinogre',
 'Zinogre Shocker': 'Descarga Zinogre', 'Zinogre Shocker+': 'Descarga Zinogre+',
 'Firestone': 'Piedra de fuego', 'Hot Spring Tckt': 'Ticket manantial',
 'Bumblepumpkin': 'Calabaza zumbona',
 'Dewy Pleura+': 'Pleura húmeda+', 'Famitsu G Ticket': 'Ticket Famitsu G',
 'Famitsu P Ticket': 'Ticket Famitsu P', 'Famitsu S Ticket': 'Ticket Famitsu S',
 'G.Agnak Beak': 'Pico G.Agnak', 'G.Rathian Spike+': 'Púa G.Rathian+',
 'G.Wroggi Brace': 'Brazales G.Wroggi', 'G.Wroggi Brace+': 'Brazales G.Wroggi+',
 'Mohran Brace': 'Brazales Mohran', 'Mohran Brace+': 'Brazales Mohran+',
 'R.Ludroth Crest': 'Crepa R.Ludroth', 'R.Ludroth Crest+': 'Crepa R.Ludroth+',
 'Lagom Plastron': 'Plastrón Lagom', 'Lagom Plastron+': 'Plastrón Lagom+',
}
mat_es = {}
for k, v in comp.items():
    mat_es.setdefault(k, v)
for k, v in pairs.items():
    mat_es.setdefault(k, v)
mat_es.update(MANUAL)

def translate_en(name):
    m = re.match(r'^(.*?)([A-Z][A-Za-z]*)(\+?)$', name)
    if not m:
        return None
    monster, part, plus = m.group(1), m.group(2), m.group(3)
    if part in PART and monster:
        return PART[part] + ' ' + monster + plus
    return None

w = json.load(open(os.path.join(ROOT, 'armas.json'), encoding='utf-8'))
wmats = set()
for t, ws in w['tipos'].items():
    for x in ws:
        for c in ('creacion', 'mejora'):
            for k in (x.get(c) or {}):
                if k != 'zenny':
                    wmats.add(k)
residual = []
for name in sorted(wmats):
    if name not in mat_es:
        tr = translate_en(name)
        if tr:
            mat_es[name] = tr
        else:
            residual.append(name)
print('materiales ES:', len(mat_es), '| residuales EN en modo ES:', len(residual))
print(residual)
mat_es_inv = {}
for k, v in mat_es.items():
    mat_es_inv.setdefault(v, k)

# inverso ES->EN con reglas para nombres ES fuera del diccionario
PART_INV = {'Cola': 'Tail', 'Escama': 'Scale', 'Garra': 'Claw', 'Piel': 'Hide',
 'Concha': 'Shell', 'Caparazon': 'Carapace', 'Min': 'Ore', 'Madera': 'Wood',
 'Hueso': 'Bone', 'Colm': 'Fang', 'Aleta': 'Fin', 'Púa': 'Claw', 'Cincha': 'Plate',
 'Medula': 'Marrow', 'Mand': 'Jaw', 'Bolsa': 'Sac', 'Cristal': 'Crystal',
 'Piedra': 'Stone', 'Hierba': 'Herb', 'Seta': 'Mushroom', 'Cuerno': 'Horn',
 'Pelaje': 'Fur', 'Pluma': 'Feather', 'Esc': 'Scale', 'Gland': 'Gland',
 'Escar': 'Beetle', 'Colmillo': 'Fang', 'Membrana': 'Webbing', 'Dorso': 'Ridge',
 'Filo': 'Razor', 'Esponjosa': 'Spongy hide', 'Ala': 'Wing', 'Con': 'Shell',
 'Esc.': 'Scale', 'Con.': 'Shell', 'Colm.': 'Fang', 'Mand.': 'Jaw', 'Gland.': 'Gland',
 'Escar.': 'Beetle', 'Esc.': 'Scale'}
ES2EN = {'Min. Carbalita': 'Carbalite Ore', 'Min. Dragonita': 'Dragonite Ore',
 'Min. Machalita': 'Machalite Ore', 'Min. Pelagicita': 'Pelagicite Ore',
 'Madera Yukumo': 'Yukumo Wood', 'Madera Yukumo+': 'Yukumo Wood+',
 'Fluido Brillante': 'Vivid Fluid', 'Hueso monstruo+': 'Monster Keenbone+',
 'Caldo monstruo': 'Monster Broth', 'Pólvora': 'Gunpowder', 'Miel': 'Honey',
 'Hiedra': 'Ivy', 'Hongo': 'Mushroom', 'Hueso': 'Bone', 'Gracium': 'Gracium',
 'Isisium': 'Isisium'}
mat_en_inv = dict(mat_es_inv)
mat_en_inv.update(ES2EN)
miss_en = []
for name in sorted(wmats):
    if name in mat_en_inv or name in mat_es:
        continue
    m = re.match(r'^([A-ZÁÉÍÓÚÑa-záéíóúñ]+\.?)\s+(.*)$', name)
    if m and m.group(1).rstrip('.') in PART_INV:
        mat_en_inv[name] = m.group(2) + ' ' + PART_INV[m.group(1).rstrip('.')]
    else:
        miss_en.append(name)
print('materiales EN->ES residuales (modo ES):', len(residual), '| ES->EN fuera de dicc:', len(miss_en))
print(miss_en[:40])

# ---------------- municiones / recubrimientos / disparos ----------------
AMMO = {'Normal': 'Normal', 'Pierce': 'Perforante', 'Pellet': 'Perdigón', 'Clust': 'Explosiva',
 'Crag': 'Pedernal', 'Slicing': 'Cortante', 'Flaming': 'Llama', 'Freeze': 'Congelante',
 'Water': 'Agua', 'Thunder': 'Trueno', 'Dragon': 'Dragón', 'Poison': 'Veneno',
 'Para': 'Parálisis', 'Sleep': 'Sueño', 'Exhaust': 'Agotamiento', 'Recov': 'Recup.',
 'Tranq': 'Tranquilizante', 'Paint': 'Pintura', 'Demon': 'Demonio', 'Armor': 'Armadura',
 'Rapid': 'Rápido', 'Spread': 'Disperso', 'Long': 'Larga', 'Wide': 'Ancha'}
COAT = {'Power Coating': 'Revest. Energia', 'Poison Coating': 'Revest. Veneno',
 '+Poison Coating': 'Revest. Veneno+', 'Para Coating': 'Revest. Parál.',
 '+Para Coating': 'Revest. Parál.+', 'Sleep Coating': 'Revest. Sueño',
 '+Sleep Coating': 'Revest. Sueño+', 'Exhaust Coating': 'Revest. Agotam.',
 'Paint Coating': 'Revest. Pintura', 'C.Range Coating': 'Revest. Cercana'}
SHOT = {'Blast': 'Explosivo', 'Focus': 'Concentrado', 'Wide': 'Disperso'}
RELOAD = {'VerySlow': 'Muy lenta', 'Slow': 'Lenta', 'Normal': 'Normal',
 'Fast': 'Rápida', 'VeryFast': 'Muy rápida'}
RECOIL = {'Light': 'Ligero', 'Moderate': 'Moderado', 'Strong': 'Grande'}

# ---------------- partes / tipos de arma / familias ----------------
PART_ES = {'head': 'Casco', 'body': 'Coraza', 'arms': 'Guantes', 'waist': 'Cintura', 'legs': 'Calzas'}
PART_EN = {'head': 'Helm', 'body': 'Mail', 'arms': 'Guards', 'waist': 'Tasset', 'legs': 'Greaves'}
WTYPE_EN = {'gran espada': 'Great Sword', 'espada larga': 'Long Sword',
 'espada y escudo': 'Sword & Shield', 'doble hoja': 'Dual Blades', 'martillo': 'Hammer',
 'cuerno musical': 'Hunting Horn', 'lanza': 'Lance', 'lanza cargada': 'Gunlance',
 'hacha y espada': 'Switch Axe', 'ballesta ligera': 'Light Bowgun',
 'ballesta pesada': 'Heavy Bowgun', 'arco': 'Bow'}
SHARP_ES = ['rojo', 'naranja', 'amarillo', 'verde', 'azul', 'blanco']
SHARP_EN = ['red', 'orange', 'yellow', 'green', 'blue', 'white']

HEAD_PART = ('Casco ', 'Gorro ', 'Sombrero ', 'Gorra ')

def familia(nombre_en):
    """misma lógica que build_app.py para obtener la serie/familia"""
    n = nombre_en.strip()
    n = re.sub(r'\s*\[(Ten|Chi)\]\s*$', '', n)
    n = re.sub(r'\s+S$', '', n)
    w = n.split()
    return ' '.join(w[:-1]) if len(w) > 1 else w[0]

# correcciones manuales para sets raros (accesorios, U-rank, marcas, etc.)
FAM_MANUAL = {
    'Black Leather': 'Cuero Negro', 'Dark Akantor': 'Akantor Oscuro', 'DarkAkantor': 'Akantor Oscuro',
    'Glass': 'Cristal', 'Head': 'Toalla Yuami',
    'Hi Courtier': 'Mutsu Supremo', 'Hi Divine': 'Amagi Supremo', 'Hi Solar': 'Hyuga Supremo',
    'Hi Yamato': 'Yamato Supremo', 'Jolly Roger': 'Jolly Roger',
    'Luxury': 'Lujo Yuami', 'Luxury Bath': 'Baño Yuami', 'Luxury Head': 'Toalla Lujo Yuami',
    'MH': 'Monster Hunter', 'Nightmare': 'Flor Calabaza', 'Oakley': 'Oakley',
    'Ranger': 'Soldado', 'Scout': 'Soldado', 'Rangura': 'Rangura', 'Street': 'Cazador',
    'Sword Saint': 'Piercing Espada', 'The Boss': 'The Boss', 'Viking': 'Viking',
    'Wyvern\'s Eye': 'Parche Wyvern', 'Kasa Yukumo': 'Kasa Yukumo', 'Yukumo': 'Yukumo',
    'Snake': 'Snake', 'Uniqlo': 'UNIQLO', 'Uniqlo Cargo': 'UNIQLO Cargo',
    'Uniqlo Cut': 'UNIQLO Cut', 'Uniqlo Knit': 'UNIQLO Knit',
}

fam_es = {}
for part in ('head', 'body', 'arms', 'waist', 'legs'):
    for a in arm[part]:
        f = familia(a['nombre_en'])
        if f in fam_es or not a.get('nombre_es'):
            continue
        es = re.sub(r'\([^)]*\)', '', a['nombre_es']).strip()
        es = re.sub(r'\s*・(Cielo|Tierra)\s*$', '', es)
        toks = es.split()
        if not toks:
            continue
        if len(toks) > 1 and toks[-1] == 'U':          # sets U-rank: «Agnaktor U»
            fam_es[f] = toks[-2] + ' U'
        else:
            fam_es[f] = toks[-1][:1].upper() + toks[-1][1:]
fam_es.update(FAM_MANUAL)

# ---------------- descripciones EN de habilidades ----------------
sk_desc_en = json.load(open(os.path.join(HERE, 'skill_desc_en.json'), encoding='utf-8'))
print('desc EN habilidades:', len(sk_desc_en))

i18n = {
 'UI': UI,
 'MAT': {'es': mat_es, 'en': mat_en_inv},
 'AMMO': AMMO, 'COAT': COAT, 'SHOT': SHOT, 'RELOAD': RELOAD, 'RECOIL': RECOIL,
 'PART_ES': PART_ES, 'PART_EN': PART_EN, 'WTYPE_EN': WTYPE_EN,
 'SHARP_ES': SHARP_ES, 'SHARP_EN': SHARP_EN, 'FAM_ES': fam_es,
 'MTX_ABBR': {'es': ['Ca', 'Co', 'G', 'Ci', 'Cz'], 'en': ['Hl', 'Ml', 'Gd', 'Ts', 'Gr']},
 'SKILL_DESC_EN': sk_desc_en,
}
p = os.path.join(ROOT, 'app', 'i18n.js')
with open(p, 'w', encoding='utf-8') as f:
    f.write('// generado por tools/build_i18n.py — no editar a mano\nwindow.I18N = ')
    f.write(out(i18n))
    f.write(';\n')
print('->', p, f'({os.path.getsize(p):,} bytes)')