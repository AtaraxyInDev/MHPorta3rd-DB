/* MHP3rd DB — presentación estilo MHGenDatabase:
   listas agrupadas (árboles de armas, sets de armadura), filas de dos niveles,
   banda de color por rareza, panel lateral de detalle interconectado. */
'use strict';
const $ = s => document.querySelector(s);
const DB = window.DB;
const I18N = window.I18N || { UI: { es: {}, en: {} } };
let LANG = localStorage.getItem('mhp3-lang') || 'es';
function T(k) { return I18N.UI[LANG][k] ?? I18N.UI.es[k] ?? k; }

const ES_FROM_EN = {};
DB.habilidades.forEach(h => { ES_FROM_EN[h.nombre_en] = h.nombre_es; });
const SKILL_NAMES_EN = DB.habilidades.map(h => h.nombre_en).sort();

/* traducción de datos por idioma */
function wName(w) { return (LANG === 'es' ? (w.nombre_es || '') : (w.nombre_en || w.nombre_es || '')).trim(); }
function tMat(n) { const d = I18N.MAT[LANG]; return (d && d[n]) || n; }
function tAmmo(name) {
  if (LANG === 'en') return name;
  return String(name).replace(/^([A-Za-z]+)(.*)$/, (m, b, r) => (I18N.AMMO[b] || b) + r);
}
function tCoat(n) { return LANG === 'en' ? n : (I18N.COAT[n] || n); }
function tShot(n) { return LANG === 'en' ? n : (I18N.SHOT[n] || n); }
function tReload(n) { return LANG === 'en' ? n : (I18N.RELOAD[n] || n); }
function tRecoil(n) { return LANG === 'en' ? n : (I18N.RECOIL[n] || n); }
function partName(p) {
  const pk = PARTE_KEY[p] || p;
  return LANG === 'es' ? (I18N.PART_ES[pk] || pk) : (I18N.PART_EN[pk] || pk);
}
function htypeName(t) {
  if (t === 'espadachín') return T('espadachin');
  if (t === 'artillero') return T('artillero');
  return T('both');
}
function genderName(g) {
  return g === 'masculino' ? T('male') : g === 'femenino' ? T('female') : T('both');
}
function sharpName(i) { return (LANG === 'es' ? I18N.SHARP_ES : I18N.SHARP_EN)[i]; }
function wTypeLabel(v) {
  const e = WEAPON_TYPES.find(t => t[0] === v);
  if (!e) return v;
  return LANG === 'es' ? e[1] : (I18N.WTYPE_EN[v] || v);
}
function skillLabel(h) { return (LANG === 'es' ? h.nombre_es : h.nombre_en) || h.nombre_en || '?'; }
function skillDesc(en) {
  if (LANG === 'en') return I18N.SKILL_DESC_EN[en] || '';
  const i = SKILL_INFO[en];
  return (i && i.descripcion) || '';
}
function elemName(en) {
  if (LANG === 'en') return en.charAt(0) + en.slice(1).toLowerCase();
  return ELEM_ES[en] || en;
}
const FAM_EN = {};
function famName(f) {
  if (LANG === 'en') {
    if (FAM_EN[f]) return FAM_EN[f];
    const g = (DB.armaduras.head || []).find(x => x.familia === f);
    let base = g ? g.nombre_en : f;
    base = base.replace(/\s+(Helm|Cap|Hat|Headgear|Mask|Crown|Horns|Visor|Goggles|Beret|Circlet|Crest)(\s[STU])?$/i, '');
    return (FAM_EN[f] = base.trim());
  }
  return I18N.FAM_ES[f] || f;
}
function num(n) { return Number(n).toLocaleString(LANG === 'es' ? 'es-ES' : 'en-US'); }

const SKILL_INFO = {};
DB.habilidades.forEach(h => { SKILL_INFO[h.nombre_en] = h; });
const SKILL_NAMES = DB.habilidades.map(h => h.nombre_es).sort();
const EN_FROM_ES = {};
DB.habilidades.forEach(h => { EN_FROM_ES[h.nombre_es] = h.nombre_en; });

const RAR = ['', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'];
const PAGE = 200;
const PART_NAME = { head: 'Casco', body: 'Coraza', arms: 'Guantes', waist: 'Cintura', legs: 'Calzas' };
const PART_ES = { cabeza: 'Casco', pecho: 'Coraza', pechuga: 'Coraza', brazos: 'Guantes', cintura: 'Cintura', piernas: 'Calzas' };
/* orden y nombres de tipos de arma según el juego (Herrería) */
const WEAPON_TYPES = [
  ['gran espada', 'Gran espada'], ['espada larga', 'Espada larga'],
  ['espada y escudo', 'Espada y escudo'], ['doble hoja', 'Espadas dobles'],
  ['martillo', 'Martillo'], ['cuerno musical', 'Cornamusa'],
  ['lanza', 'Lanza'], ['lanza cargada', 'Lanza pistola'],
  ['hacha y espada', 'Hacha espada'], ['ballesta ligera', 'Ball. ligera'],
  ['ballesta pesada', 'Ball. pesada'], ['arco', 'Arco'],
];
const SHARP_COLORS = ['#ff0032', '#ff3f00', '#ffca00', '#41f000', '#1569ff', '#f0f0f0'];
const SHARP_NAMES = ['rojo', 'naranja', 'amarillo', 'verde', 'azul', 'blanco'];

let detailPushed = false;   // ¿hay una entrada de historial reservada al panel de detalle?
const state = {
  tab: 'armas', kind: '', q: '', skill: '', skillQ: '', points: 0, slots: 0, rarity: 0,
  elem: '', sort: '',             // filtros propios de armas: elemento y orden de ataque/afinidad
  htype: 'espadachín',   // filtro por defecto en armaduras: maestro vs artillero
  open: {},          // grupos expuestos manualmente { clave: bool }
  allOpen: null,     // anulación global: null | true | false
  shown: PAGE, selected: null, selectedKey: '',
};

/* ---------- utilidades ---------- */
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function norm(s) { return s.trim().toLowerCase(); }
function rarCls(r) { return 'q' + r; }
function isFiltered() { return !!(state.q || state.skill || state.skillQ || state.points || state.slots || state.rarity || state.kind || state.elem || state.sort); }

function chipHtml(h) {
  const neg = (h.puntos ?? 0) < 0;
  const pts = h.puntos == null ? '' : ` ${h.puntos > 0 ? '+' : ''}${h.puntos}`;
  const nm = skillLabel(h);
  return `<span class="chip${neg ? ' neg' : ''}" data-skill="${esc(h.nombre_en || '')}">${esc(nm)}${pts}</span>`;
}
function chipRow(list) { return (list || []).map(chipHtml).join(' '); }

/* ---------- ventana de habilidad (estilo in-game) ---------- */
function openSkillPop(en) {
  const info = SKILL_INFO[en];
  if (!info) return;
  const nm = skillLabel(info);
  $('#sp-title').textContent = nm;
  $('#sp-desc').textContent = skillDesc(en) || info.descripcion || '';
  $('#sp-act-head').textContent = T('skill_act');
  const nvs = (info.niveles || []).slice().sort((a, b) => a - b);
  $('#sp-rows').innerHTML = nvs.map((pts, i) => ({ pts, lv: i + 1 })).reverse().map(r =>
    `<div class="sp-row${r.pts < 0 ? ' neg' : ''}"><span class="p">${r.pts}</span><span class="arr">▶</span>` +
    `<span class="lv">${esc(nm)} ${r.pts < 0 ? r.pts : '+' + r.lv}</span></div>`).join('');
  $('#skill-pop').hidden = false;
}
function closeSkillPop() { $('#skill-pop').hidden = true; }

function sharpBars(arr, scale) {
  const a = arr || [];
  const tot = a.reduce((s, v) => s + v, 0);
  if (!tot) return '';
  return `<span class="sharpbar" style="width:min(${Math.round(tot * scale)}px,100%)">${a.map((v, i) =>
    `<span style="flex:${Math.max(1, v)} 1 2px;background:${SHARP_COLORS[i]}" title="${sharpName(i)}: ${v}"></span>`).join('')}</span>`;
}
function slotDots(n) { return n ? '●'.repeat(n) : '—'; }

/* ---------- elementos ---------- */
const ELEM_ES = { Fire: 'Fuego', Water: 'Agua', Thunder: 'Trueno', Ice: 'Hielo',
  Dragon: 'Dragón', Poison: 'Veneno', Paralyze: 'Parálisis', Sleep: 'Sueño' };
const ELEM_KEYS = Object.keys(ELEM_ES);
function elemHtml(sp) {
  if (!sp) return '—';
  const m = String(sp).match(/^([A-Za-z]+)\s*(-?\d+)?$/);
  const en = m && m[1];
  const nm = en && elemName(en);
  if (!nm) return esc(sp);
  const ic = (window.ELEM_ICONS || {})[en] || '';
  return `<span class="elem" title="${esc(nm)}">${ic}${esc(nm)}${m[2] ? ' ' + m[2] : ''}</span>`;
}

function matsHtml(d) {
  if (!d) return `<p class="note">${esc(T('cannot_create'))}</p>`;
  let rows = '';
  for (const [k, v] of Object.entries(d)) {
    if (k === 'zenny') continue;
    rows += `<tr><td>${esc(tMat(k))}</td><td>×${v}</td></tr>`;
  }
  if (d.zenny != null) rows += `<tr><td>${esc(T('price'))}</td><td class="zenny">${num(d.zenny)} z</td></tr>`;
  return `<table>${rows}</table>`;
}
function statTable(pairs) {
  return '<table>' + pairs.filter(p => p[1] !== '' && p[1] != null)
    .map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('') + '</table>';
}

/* ---------- filtrado ---------- */
function armasList() { return state.kind ? DB.armas.tipos[state.kind] : weaponListAll(); }
function weaponListAll() { return Object.values(DB.armas.tipos).flat(); }
function filterWeapon(w) {
  if (state.q && !(w.nombre_es + ' ' + w.nombre_en).toLowerCase().includes(state.q)) return false;
  if (state.rarity && w.rareza < state.rarity) return false;
  if (state.slots && (w.ranuras || 0) < state.slots) return false;
  if (state.elem) {
    const m = String(w.especial || '').match(/^([A-Za-z]+)/);
    if (!m || m[1] !== state.elem) return false;
  }
  return true;
}
function gearAll() {
  return Object.values(DB.armaduras).flat();
}
function filterGear(g) {
  if (state.q && !(g.nombre_es + ' ' + (g.nombre_en || '')).toLowerCase().includes(state.q)) return false;
  if (state.rarity && g.rareza < state.rarity) return false;
  if (state.slots && (g.ranuras || 0) < state.slots) return false;
  if (state.skillQ || state.skill) {
    const q = state.skillQ;
    if (!(g.habilidades || []).some(h => gearSkillOk(h, q))) return false;
  }
  return true;
}
/* un habilidad pasa si contiene el texto escrito y cumple puntos exactos si hay match canónico */
function gearSkillOk(h, q) {
  const es = (h.nombre_es || '').toLowerCase(), en = (h.nombre_en || '').toLowerCase();
  if (q && !(es.includes(q) || en.includes(q))) return false;
  if (state.skill && h.nombre_en !== state.skill) return false;
  if (state.points && (h.puntos || 0) < state.points) return false;
  return true;
}
function filterCharm(c) {
  if (state.q && !c.nombre_es.toLowerCase().includes(state.q)) return false;
  if (state.slots && c.ranuras < state.slots) return false;
  if (state.kind && String(c.tabla) !== state.kind) return false;
  if (state.skillQ || state.skill) {
    const q = state.skillQ;
    const ok = [c.habilidad_1, c.habilidad_2].some(h => h && gearSkillOk(h, q));
    if (!ok) return false;
  }
  return true;
}

/* ---------- agrupadores ---------- */
const rootCache = {};
function weaponRoot(w, list) {
  const byEn = rootCache[state.kind] || (rootCache[state.kind] = {});
  const key = w.nombre_en;
  if (byEn[key]) return byEn[key];
  let cur = w, guard = 0;
  while (cur.padre && byEn[cur.padre] && guard++ < 50) cur = byEn[cur.padre];
  byEn[key] = cur.nombre_en;
  return cur.nombre_en;
}
function weaponByEn(list) {
  const m = {};
  list.forEach(w => { m[w.nombre_en] = w; });
  return m;
}
const ALL_BY_EN = weaponByEn(Object.values(DB.armas.tipos).flat());

/* ---------- disparos: arco y ballestas ---------- */
function munStr(v) {
  if (Array.isArray(v)) {
    const a = v.map(x => x || '');
    while (a.length && a[a.length - 1] === '') a.pop();
    return a.join('·') || '—';
  }
  return String(v);
}
/* líneas con etiqueta para arco/ballestas (munición, disparo, cargas, recub., recarga, retroceso) */
function gunLinesHtml(w, byEn, skipRr) {
  const blk = (label, inner) => `<div class="wblk"><span class="wtag">${esc(label)}</span>${inner}</div>`;
  const parent = w.padre && byEn ? byEn[w.padre] : null;
  const hasParent = !!parent;
  let out = '';
  if (w.municiones || w.fuego_rapido) {
    const chips = [];
    const prevMun = parent ? parent.municiones : null;
    for (const [name, val] of Object.entries(w.municiones || {})) {
      const pv = prevMun ? prevMun[name] : undefined;
      const cs = munStr(val), ps = pv === undefined ? null : munStr(pv);
      const cls = !hasParent ? '' : (pv === undefined ? ' new' : (ps !== cs ? ' up' : ''));
      const nm = tAmmo(name);
      const txt = !hasParent ? `${nm} ${cs}`
        : (pv === undefined ? '+ ' + nm : (ps !== cs ? `${nm} ${ps}→${cs}` : `${nm} ${cs}`));
      chips.push(`<span class="am${cls}" title="${esc(T('ammo'))}">${esc(txt)}</span>`);
    }
    const prevF = parent ? (parent.fuego_rapido || []).map(f => f[0]) : null;
    for (const f of (w.fuego_rapido || [])) {
      const isNew = hasParent && prevF && !prevF.includes(f[0]);
      chips.push(`<span class="am${isNew ? ' new' : ''}" title="${esc(T('rapid'))}">${isNew ? '+ ' : ''}${esc(f[0])} ×${f[1]}${f[2] ? ` (${esc(f[2])})` : ''}</span>`);
    }
    out += blk(T('ammo') + ':', `<span class="ammo block">${chips.join('')}</span>`);
  }
  if (w.disparo_arco) out += blk(T('shot_type') + ':', `<span class="am tag">${esc(tShot(w.disparo_arco))}</span>`);
  if (w.granadas) {
    const chips = [].concat(w.granadas).map(g => {
      const m = /^(.*?)\s+Lv\s*(\d)/.exec(g);
      return m ? `<span class="am tag">${esc(tAmmo(m[1]))} Lv ${m[2]}</span>`
               : `<span class="am tag">${esc(tAmmo(g))}</span>`;
    });
    out += blk(T('grenades') + ':', `<span class="ammo block">${chips.join('')}</span>`);
  }
  if (w.cargas) {
    const chips = (w.cargas || []).map(c => {
      const isNew = c.startsWith('+');
      const cc = isNew ? c.slice(1) : c;
      return `<span class="am${isNew ? ' new' : ''}">${esc(isNew ? '+ ' + tAmmo(cc) : tAmmo(cc))}</span>`;
    });
    out += blk(T('cargas') + ':', `<span class="ammo block">${chips.join('')}</span>`);
  }
  if (w.recubrimientos) out += blk(T('coatings') + ':', `<span class="ammo block"><span class="am tag">${esc(w.recubrimientos.map(tCoat).join(' · '))}</span></span>`);
  if (!skipRr && w.recarga) out += blk(T('rec') + ':', `<span class="am tag">${esc(tReload(w.recarga))}</span>`);
  if (!skipRr && w.retroceso) out += blk(T('retro') + ':', `<span class="am tag">${esc(tRecoil(w.retroceso))}</span>`);
  return out;
}
function groupLabel(familia, variante) {
  if (variante === 'S') return familia + ' S';
  if (variante === 'Cielo') return familia + '·Cielo';
  if (variante === 'Tierra') return familia + '·Tierra';
  return familia;
}

/* ---------- render: grupos ---------- */
function groupHtml(key, title, metaHtml, rowsHtml, defaultOpen) {
  const open = state.allOpen !== null ? state.allOpen
    : (state.open[key] !== undefined ? state.open[key] : defaultOpen);
  return `<div class="grp${open ? ' open' : ''}" data-grp="${esc(key)}">
    <div class="grp-h">
      <span class="arrow">▶</span><span class="gname">${title}</span>
      <span class="gmeta">${metaHtml}</span>
    </div>
    <div class="grp-body">${rowsHtml}</div>
  </div>`;
}

function rowHtml(key, rCls, l1, l2, l3) {
  return `<div class="row ${rCls}${state.selectedKey === key ? ' sel' : ''}" data-key="${esc(key)}">
    <div class="l1">${l1}</div><div class="l2">${l2}</div>${l3 || ''}</div>`;
}

/* líneas de receta con etiqueta propia (Creación / Mejora) */
function recipeLine(w) {
  let out = '';
  for (const [campo, titulo] of [['creacion', T('create')], ['mejora', T('upgrade')]]) {
    const d = w[campo];
    if (!d) continue;
    const mats = Object.entries(d).filter(([k]) => k !== 'zenny');
    if (!mats.length && d.zenny == null) continue;
    const txt = mats.slice(0, 4).map(([k, v]) => `${tMat(k)} ×${v}`).join(', ') + (mats.length > 4 ? ` (+${mats.length - 4})` : '');
    out += `<div class="wblk"><span class="wtag">${esc(titulo)}:</span> <span class="wmat">${esc(txt)}${d.zenny != null ? ` · ${num(d.zenny)}z` : ''}</span></div>`;
  }
  return out;
}

/* bloques de afilado (Base / +1) */
function sharpLinesHtml(w) {
  let out = '';
  if (w.afilado) {
    if (w.afilado['+0']) out += `<div class="wblk"><span class="wtag">${esc(T('base'))}:</span>${sharpBars(w.afilado['+0'], 2)}</div>`;
    if (w.afilado['+1']) out += `<div class="wblk"><span class="wtag">+1:</span>${sharpBars(w.afilado['+1'], 2)}</div>`;
  }
  return out;
}

/* nodo del árbol de arma con sus ramas anidadas */
function weaponNodeHtml(w, byEn, depth) {
  const row = rowHtml(
    'w:' + w.nombre_en, rarCls(w.rareza),
    `<span class="nm ${RAR[w.rareza]}">${esc(wName(w))}</span>`,
    `<span>ATK ${w.ataque}</span>·<span>${w.afinidad}%</span>·<span class="slots">${slotDots(w.ranuras)}</span>` +
      (w.especial ? `·${elemHtml(w.especial)}` : ''),
    sharpLinesHtml(w) + gunLinesHtml(w, byEn) + recipeLine(w));
  const kids = (w.hijos || []).filter(c => byEn[c]);
  if (!kids.length) return row;
  return row + '<div class="tkids">' + kids.map(c => weaponNodeHtml(byEn[c], byEn, depth + 1)).join('') + '</div>';
}

/* familias que tienen casco «Cap» (artillero) y «Helm/Hat» (maestro) */
const CAP_RE = /\bCap(?:\s[STU])?$/;
const FAM_CAP = new Set();
for (const g of DB.armaduras.head) if (CAP_RE.test(g.nombre_en) && g.familia) FAM_CAP.add(g.familia);
function headHtypes(g) {
  if (!g.familia) return g.tipo === 'ambos' ? ['espadachín', 'artillero'] : [g.tipo];
  if (CAP_RE.test(g.nombre_en)) return ['artillero'];
  if (FAM_CAP.has(g.familia)) return ['espadachín'];
  return g.tipo === 'ambos' ? ['espadachín', 'artillero'] : [g.tipo];
}
function pickSetPiece(same, item) {
  if (same.length > 1 && item.tipo) {
    const caps = same.filter(g => CAP_RE.test(g.nombre_en));
    if (caps.length && caps.length < same.length) {
      const pref = item.tipo === 'artillero' ? caps : same.filter(g => !CAP_RE.test(g.nombre_en));
      const m = pref.find(x => x.tipo === item.tipo) || pref[0];
      if (m) return m;
    }
  }
  return same.find(x => x.nombre_en === item.nombre_en) || same.find(x => x.tipo === item.tipo) || same[0];
}

/* ---------- vistas ---------- */
function renderWeapons() {
  const list = armasList();
  const byEn = weaponByEn(list);
  // el tipo de arma mantiene el árbol; búsqueda/rareza/ranuras/habilidad/elemento aplanan; el orden aplana y ordena
  const sorting = !!state.sort;
  const filtering = !!(state.q || state.skill || state.points || state.slots || state.rarity || state.elem || state.sort);
  let html = '', total = 0;
  if (sorting) {
    const [k, dir] = state.sort.split('-');
    const sign = dir === 'asc' ? -1 : 1;
    const shown = list.filter(filterWeapon).sort((a, b) => {
      const va = k === 'atk' ? (a.ataque || 0) : (a.afinidad || 0);
      const vb = k === 'atk' ? (b.ataque || 0) : (b.afinidad || 0);
      return (vb - va) * sign || b.rareza - a.rareza;
    });
    total = shown.length;
    html = shown.map(w => rowHtml(
      'w:' + w.nombre_en, rarCls(w.rareza),
      `<span class="nm ${RAR[w.rareza]}">${esc(wName(w))}</span>`,
      `<span>ATK ${w.ataque}</span>·<span>${w.afinidad}%</span>·<span class="slots">${slotDots(w.ranuras)}</span>` +
        (w.especial ? `·${elemHtml(w.especial)}` : ''),
      sharpLinesHtml(w) + gunLinesHtml(w, ALL_BY_EN) + recipeLine(w))).join('');
  } else if (filtering) {
    const shown = list.filter(filterWeapon);
    total = shown.length;
    const groups = new Map();
    for (const w of shown) {
      const root = weaponRoot(w, byEn);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(w);
    }
    for (const [root, items] of groups) {
      const rw = byEn[root];
      const meta = `<span class="muted">${items.length} ${esc(T('weapons'))}</span>`;
      const rows = items.map(w => rowHtml(
        'w:' + w.nombre_en, rarCls(w.rareza),
        `<span class="nm ${RAR[w.rareza]}">${esc(wName(w))}</span>`,
        `<span>ATK ${w.ataque}</span>·<span>${w.afinidad}%</span>·<span class="slots">${slotDots(w.ranuras)}</span>` +
          (w.especial ? `·${elemHtml(w.especial)}` : ''),
        sharpLinesHtml(w) + gunLinesHtml(w, ALL_BY_EN) + recipeLine(w))).join('');
      html += groupHtml('wg:' + root,
        `<span class="${rw ? RAR[rw.rareza] : ''}">${esc(root ? wName(byEn[root]) : root)}</span>`,
        meta, rows, true);
    }
  } else {
    total = list.length;
    const roots = list.filter(w => !w.padre);
    for (const root of roots) {
      // contar todas las armas del subárbol
      const cnt = (() => { let n = 0; const st = [root.nombre_en]; const seen = new Set();
        while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x); n++;
          (byEn[x]?.hijos || []).forEach(c => { if (byEn[c]) st.push(c); }); } return n; })();
      html += groupHtml('wt:' + root.nombre_en,
        `<span class="${RAR[root.rareza]}">${esc(wName(root))}</span>`,
        `<span class="muted">${cnt} ${esc(T('weapons'))}</span>`,
        weaponNodeHtml(root, byEn, 0), true);
    }
  }
  return { html, total };
}

function renderArmors() {
  const parts = state.kind ? [state.kind] : Object.keys(DB.armaduras);
  const shown = [];
  for (const p of parts) for (const g of DB.armaduras[p]) {
    if (state.htype) {
      if (p === 'head') { if (!headHtypes(g).includes(state.htype)) continue; }
      else if (g.tipo !== 'ambos' && g.tipo !== state.htype) continue;
    }
    if (filterGear(g)) { g.__pk = p; shown.push(g); }
  }
  const groups = new Map();
  for (const g of shown) {
    const fam = g.familia || '—';
    const var_ = g.variante || '';
    const htypes = state.htype ? [state.htype]
      : (g.__pk === 'head' ? headHtypes(g) : (g.tipo === 'ambos' ? ['espadachín', 'artillero'] : [g.tipo]));
    for (const ht of htypes) {
      const key = fam + '|' + var_ + '|' + ht;
      if (!groups.has(key)) groups.set(key, { fam, var_, ht, items: [] });
      groups.get(key).items.push(g);
    }
  }
  let html = '';
  let entries = [...groups.entries()];
  const sortDef = state.sort === 'def-desc' ? 1 : state.sort === 'def-asc' ? -1 : 0;
  if (sortDef) {
    // ordena piezas dentro de cada set y los sets por su defensa máxima
    for (const [, gr] of entries)
      gr.items.sort((a, b) => (b.defensa_max - a.defensa_max) * sortDef || (b.defensa_base - a.defensa_base) * sortDef);
    const maxOf = gr => Math.max(...gr.items.map(i => i.defensa_max));
    entries.sort((a, b) => (maxOf(b[1]) - maxOf(a[1])) * sortDef);
  }
  for (const [key, gr] of entries) {
    const items = gr.items, fam = gr.fam, var_ = gr.var_, ht = gr.ht;
    const defSumBase = items.reduce((s, i) => s + i.defensa_base, 0);
    const defSumMax = items.reduce((s, i) => s + i.defensa_max, 0);
    // habilidades agregadas del set
    const agg = {};
    for (const it of items) for (const h of (it.habilidades || [])) {
      if (!agg[h.nombre_en]) agg[h.nombre_en] = { nombre_en: h.nombre_en, nombre_es: h.nombre_es, puntos: 0 };
      agg[h.nombre_en].puntos += h.puntos;
    }
    const aggList = Object.values(agg).filter(s => s.puntos !== 0);
    const mtx = armorSkillMatrixHtml({ familia: gr.fam, variante: gr.var_, tipo: gr.ht, nombre_en: '' });
    const meta = `<span class="muted">${items.length} ${esc(T('pieces'))}</span>` +
      `<span class="def" title="${esc(T('def_sum'))}">${esc(T('def'))} ${defSumBase}–${defSumMax}</span>` +
      `<span class="elemset">${armorElemChips({ familia: gr.fam, variante: gr.var_, tipo: gr.ht, nombre_en: '' })}</span>` +
      (mtx ? `<div class="hdr-mtx">${mtx}</div>` : `<span class="agg">${chipRow(aggList)}</span>`);
    const rowsReal = items.map(g => rowHtml(
      'g:' + g.__pk + ':' + g.nombre_en, rarCls(g.rareza),
      `<span class="part">${esc(partName(g.parte))}</span>` +
      `<span class="nm ${RAR[g.rareza]}">${esc(wName(g))}</span>` +
      `<span class="slots">${slotDots(g.ranuras)}</span>`,
      `<span>${esc(T('def'))} ${g.defensa_base}–${g.defensa_max}</span>` + chipRow(g.habilidades)
    )).join('');
    html += groupHtml('ag:' + key,
      `<span>${esc(groupLabel(famName(fam), var_))}</span><span class="htype ${ht === 'espadachín' ? 'bm' : 'gun'}">${esc(htypeName(ht))}</span>`,
      meta, rowsReal, true);
  }
  return { html, total: shown.length };
}

function renderJewels() {
  const shown = DB.joyas.filter(filterGear);
  const rows = shown.map(g => rowHtml(
    'j:' + g.nombre_es, rarCls(g.rareza),
    `<span class="nm ${RAR[g.rareza]}">${esc(wName(g))}</span>` +
    `<span class="slots">${slotDots(g.ranuras)}</span><span class="muted rar">R${g.rareza}</span>`,
    chipRow(g.habilidades) || '<span class="muted">—</span>'
  )).join('');
  return { html: rows, total: shown.length };
}

function renderCharms() {
  const shown = DB.talismanes.filter(filterCharm);
  const view = shown.slice(0, state.shown);
  const rows = view.map(c => rowHtml(
    'c:' + c.id, '',
    `<span class="nm">${esc(wName(c))}</span>` +
      `<span class="slots">${slotDots(c.ranuras)}</span>` +
      `<span class="muted">${esc(T('table_hdr'))} ${c.tabla}</span><span class="muted">#${c.id}</span>`,
    (chipRow(c.habilidad_1 ? [c.habilidad_1] : []) || '<span class="muted">—</span>') +
      (c.habilidad_2 ? ` <span class="sksep">·</span> ` + chipRow([c.habilidad_2]) : ''),
    '')).join('');
  return { html: rows, total: shown.length };
}

const SK_CAT_ORDER = ['Ofensiva', 'Defensiva', 'Resistencia', 'Espadachín', 'Arco y ballestas', 'Recolección', 'General'];
const SK_CAT_COLOR = {
  'Ofensiva': '#ff5a5a', 'Defensiva': '#4f8ff7', 'Resistencia': '#d9a441', 'Espadachín': '#b06df5',
  'Arco y ballestas': '#ff9d3b', 'Recolección': '#58c46a', 'General': '#9a917f'};
const SK_CAT_EN = {
  'Ofensiva': 'Offensive', 'Defensiva': 'Defensive', 'Resistencia': 'Resistance', 'Espadachín': 'Blademaster',
  'Arco y ballestas': 'Bow / Gunner', 'Recolección': 'Farming', 'General': 'General'};

function renderSkills() {
  const shown = DB.habilidades.filter(h =>
    !state.q || (h.nombre_es + ' ' + h.nombre_en + ' ' + (h.descripcion || '') + ' ' + (skillDesc(h.nombre_en) || '')).toLowerCase().includes(state.q));
  const byCat = {};
  for (const h of shown) {
    const c = h.categoria || 'General';
    (byCat[c] = byCat[c] || []).push(h);
  }
  let html = '';
  for (const cat of SK_CAT_ORDER) {
    const list = byCat[cat];
    if (!list || !list.length) continue;
    const rows = list.map(h => {
      const badge = h.tipo && h.tipo !== 'ambos'
        ? `<span class="htype ${h.tipo === 'espadachín' ? 'bm' : 'gun'}">${esc(htypeName(h.tipo))}</span>` : '';
      const pts = h.niveles && h.niveles.length
        ? `<span class="ptschip">▲ ${h.niveles[0]} ${esc(T('pts'))}</span>` : '';
      const lv = h.niveles && h.niveles.length > 1
        ? `<span class="lvl">${h.niveles.map(n => n + ' ' + esc(T('pts'))).join(' · ')}</span>` : '';
      return rowHtml('s:' + h.nombre_en, '',
        `<span class="skdot" style="background:${SK_CAT_COLOR[cat] || '#9a917f'}"></span>` +
        `<span class="nm">${esc(skillLabel(h))}</span>${pts}${badge}` + lv,
        `<span class="dsc">${esc(skillDesc(h.nombre_en) || h.descripcion || '')}</span>`);
    }).join('');
    html += groupHtml('sk:' + cat,
      `<span class="skdot" style="background:${SK_CAT_COLOR[cat] || '#9a917f'}"></span>` +
      esc(LANG === 'en' ? (SK_CAT_EN[cat] || cat) : cat),
      `<span class="muted">${list.length}</span>`, rows, true);
  }
  return { html, total: shown.length };
}

/* ---------- render principal ---------- */
function render() {
  let res;
  switch (state.tab) {
    case 'armas': res = renderWeapons(); break;
    case 'armaduras': res = renderArmors(); break;
    case 'joyas': res = renderJewels(); break;
    case 'talismanes': res = renderCharms(); break;
    default: res = renderSkills();
  }
  $('#list').innerHTML = res.html;
  $('#empty').hidden = res.total > 0;
  $('#more').hidden = !(state.tab === 'talismanes' && res.total > state.shown);
  $('#count').textContent = `${num(res.total)} ${T('results')}`;

  // grupos
  $('#list').querySelectorAll('.grp-h').forEach(h => h.onclick = () => {
    const key = h.parentElement.dataset.grp;
    const cur = h.parentElement.classList.contains('open');
    state.open[key] = !cur;
    state.allOpen = null;
    h.parentElement.classList.toggle('open', !cur);
  });
  // filas (un segundo clic sobre la misma fila cierra el panel)
  $('#list').querySelectorAll('.row').forEach(r => r.onclick = e => {
    const chip = e.target.closest('.chip');
    if (chip && chip.dataset.skill) { openSkillPop(chip.dataset.skill); return; }
    const key = r.dataset.key;
    if ($('#detail').hidden === false && state.selectedKey === key) { closeDetail(); return; }
    selectByKey(key, r);
  });
  $('#list').querySelectorAll('tbody tr').forEach(tr => tr.onclick = e => {
    const chip = e.target.closest('.chip');
    if (chip && chip.dataset.skill) { openSkillPop(chip.dataset.skill); return; }
    const key = tr.dataset.key;
    if ($('#detail').hidden === false && state.selectedKey === key) { closeDetail(); return; }
    selectByKey(key, tr);
  });
  saveCfg();
}

function selectByKey(key, el) {
  state.selectedKey = key;
  const [tipo, ...rest] = key.split(':');
  let item = null;
  if (tipo === 'w') item = armasList().find(w => w.nombre_en === rest.join(':'));
  else if (tipo === 'g') {
    const parte = rest[0], nombre = rest.slice(1).join(':');
    item = (DB.armaduras[parte] || []).find(g => g.nombre_en === nombre);
  } else if (tipo === 'j') item = DB.joyas.find(j => j.nombre_es === rest.join(':'));
  else if (tipo === 'c') item = DB.talismanes.find(c => String(c.id) === rest.join(':'));
  else if (tipo === 's') item = DB.habilidades.find(h => h.nombre_en === rest.join(':'));
  if (!item) return;
  state.selected = item;
  $('#list').querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
  if (el) el.classList.add('sel');
  showDetail(item);
}

/* ---------- navegación ---------- */
/* ---------- panel de detalle + historial ----------
   Al abrir el panel se empuja una entrada de historial para que el botón/gesto
   «atrás» del móvil la cierre en vez de salir de la app. */
function hideDetail() {
  $('#detail').hidden = true;
  document.body.classList.remove('detail-open');
  state.selected = null; state.selectedKey = '';
  $('#list').querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
}
function closeDetail() {
  hideDetail();
  if (detailPushed) { detailPushed = false; history.back(); } // el popstate posterior no hace nada
}
window.addEventListener('popstate', () => {
  detailPushed = false;
  if (!$('#detail').hidden) hideDetail();
});

function switchTab(tab, keepDetail) {
  $('#tabs .active').classList.remove('active');
  const btn = $(`#tabs button[data-tab="${tab}"]`);
  if (btn) btn.classList.add('active');
  state.tab = tab;
  Object.assign(state, { q: '', kind: '', skill: '', skillQ: '', points: 0, slots: 0, rarity: 0, elem: '', sort: '', htype: 'espadachín', shown: PAGE, selected: null, selectedKey: '', open: {} });
  $('#q').value = '';
  $('#f-skill').value = '';
  if (!keepDetail) {
    hideDetail();
    if (detailPushed) { detailPushed = false; history.back(); }
  }
  syncToolbar(); render();
}

/* ---------- detalle ---------- */
function skillDetailTable(list) {
  return '<table>' + (list || []).map(s => `<tr><td>${chipHtml(s)}</td><td></td></tr>`).join('') + '</table>';
}
function skillRelated(en) {
  const gear = [], jewels = [];
  for (const part of Object.keys(DB.armaduras))
    for (const g of DB.armaduras[part])
      if ((g.habilidades || []).some(h => h.nombre_en === en)) gear.push(g);
  for (const j of DB.joyas)
    if ((j.habilidades || []).some(h => h.nombre_en === en)) jewels.push(j);
  let charms = 0;
  for (const c of DB.talismanes)
    if ([c.habilidad_1, c.habilidad_2].some(h => h && h.nombre_en === en)) charms++;
  return { gear, jewels, charms };
}
function weaponTreeHtml(w) {
  const byEn = weaponByEn(armasList());
  if (!w.padre && !(w.hijos && w.hijos.length)) return '';
  let h = `<h3>${esc(T('tree'))}</h3><div class="tree">`;
  const chain = [];
  let cur = w;
  while (cur.padre && byEn[cur.padre]) { cur = byEn[cur.padre]; chain.unshift(cur); }
  for (const a of chain)
    h += `<div class="tnode" data-w="${esc(a.nombre_en)}">${esc(wName(a))}</div>`;
  h += `<div class="tnode cur" data-w="${esc(w.nombre_en)}">${esc(wName(w))}</div>`;
  const seen = new Set([w.nombre_en]);
  const walk = (en, depth) => {
    const x = byEn[en];
    if (!x || seen.has(en)) return;
    seen.add(en);
    h += `<div class="tnode" style="margin-left:${14 + depth * 12}px" data-w="${esc(en)}">${esc(wName(x))}</div>`;
    (x.hijos || []).forEach(c => walk(c, depth + 1));
  };
  (w.hijos || []).forEach(c => walk(c, 0));
  h += '</div>';
  if (w.padre && byEn[w.padre]) {
    const sib = (byEn[w.padre].hijos || []).filter(x => x !== w.nombre_en && byEn[x]);
    if (sib.length) {
      h += `<p class="note">${esc(T('alt_upgrades'))} «${esc(wName(byEn[w.padre]))}»: `;
      h += sib.map(x => `<a class="link" data-w="${esc(x)}">${esc(wName(byEn[x]))}</a>`).join(', ') + '</p>';
    }
  }
  return h;
}
/* matriz estilo «Datos habilidad» del juego: habilidades × piezas del set */
const MTX_PARTS = [['head', 'Casco', 'Ca'], ['body', 'Coraza', 'Co'], ['arms', 'Guantes', 'G'],
  ['waist', 'Cintura', 'Ci'], ['legs', 'Calzas', 'Cz']];
function mtxParts() {
  const ab = I18N.MTX_ABBR[LANG] || MTX_PARTS.map(p => p[2]);
  return MTX_PARTS.map((p, i) => [p[0], partName(p[0]), ab[i]]);
}
const PARTE_KEY = { cabeza: 'head', pecho: 'body', pechuga: 'body', brazos: 'arms', cintura: 'waist', piernas: 'legs' };
function armorSkillMatrixHtml(item, solo) {
  const rows = {};
  let parts = mtxParts();
  if (solo) {
    const pk = PARTE_KEY[item.parte] || 'head';
    parts = mtxParts().filter(p => p[0] === pk);
    for (const s of (item.habilidades || [])) {
      const a = rows[s.nombre_en] || (rows[s.nombre_en] = { en: s.nombre_en, es: s.nombre_es, por: {}, tot: 0 });
      a.por[pk] = (a.por[pk] || 0) + s.puntos;
      a.tot += s.puntos;
    }
  } else {
    if (!item.familia) return '';
    for (const [pk] of MTX_PARTS) {
      const same = (DB.armaduras[pk] || []).filter(g => g.familia === item.familia &&
        g.variante === (item.variante || '') &&
        (g.tipo === item.tipo || g.tipo === 'ambos' || item.tipo === 'ambos'));
      const g = pickSetPiece(same, item);
      if (!g) continue;
      for (const s of (g.habilidades || [])) {
        const a = rows[s.nombre_en] || (rows[s.nombre_en] = { en: s.nombre_en, es: s.nombre_es, por: {}, tot: 0 });
        a.por[pk] = (a.por[pk] || 0) + s.puntos;
        a.tot += s.puntos;
      }
    }
  }
  const list = Object.values(rows).filter(r => r.tot !== 0)
    .sort((a, b) => Math.abs(b.tot) - Math.abs(a.tot) || (a.en || '').localeCompare(b.en || ''));
  if (!list.length) return '';
  let h = '<table class="mtx"><thead><tr><th></th>' +
    parts.map(p => `<th title="${esc(p[1])}">${esc(p[2])}</th>`).join('') +
    `<th title="${esc(T('total_points'))}">Tot</th></tr></thead><tbody>`;
  for (const r of list) {
    const info = SKILL_INFO[r.en];
    const act = info && info.niveles && info.niveles.length && r.tot >= 0 && r.tot >= info.niveles[0];
    const nm = LANG === 'es' ? r.es : r.en;
    h += `<tr><td><span class="chip${r.tot < 0 ? ' neg' : ''}" data-skill="${esc(r.en)}" title="${esc(skillDesc(r.en) || nm)}">${esc(nm)}</span></td>` +
      parts.map(p => {
        const v = r.por[p[0]] || 0;
        return `<td class="${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}">${v || ''}</td>`;
      }).join('') +
      `<td class="tot${act ? ' act' : ''}">${act ? '▶ ' : ''}${r.tot}</td></tr>`;
  }
  return h + '</tbody></table>';
}

/* piezas elegidas del set (mismo criterio que la matriz de habilidades) */
function setPieces(item) {
  const out = {};
  if (!item.familia) return out;
  for (const [pk] of MTX_PARTS) {
    const same = (DB.armaduras[pk] || []).filter(g => g.familia === item.familia &&
      g.variante === (item.variante || '') &&
      (g.tipo === item.tipo || g.tipo === 'ambos' || item.tipo === 'ambos'));
    const g = pickSetPiece(same, item);
    if (g) out[pk] = g;
  }
  return out;
}
const SET_ELEMS = [['fuego', 'Fire'], ['agua', 'Water'], ['hielo', 'Ice'],
  ['trueno', 'Thunder'], ['dragon', 'Dragon']];
function armorElemChips(item) {
  const pieces = setPieces(item);
  const chips = [];
  for (const [k, en] of SET_ELEMS) {
    let t = 0;
    for (const g of Object.values(pieces)) t += (g.resistencias && g.resistencias[k]) || 0;
    const cls = t > 0 ? 'pos' : t < 0 ? 'neg' : 'zero';
    chips.push(`<span class="er ${cls}" title="${esc(T('res_to') + ' ' + elemName(en))}">${(window.ELEM_ICONS || {})[en] || ''}${t > 0 ? '+' + t : t}</span>`);
  }
  return chips.join('');
}

function armorSetHtml(item) {
  if (!item.familia) return '';
  const rows = [];
  for (const [pk] of mtxParts()) {
    const lst = DB.armaduras[pk] || [];
    const same = lst.filter(g => g.familia === item.familia && g.variante === (item.variante || '') &&
      (g.tipo === item.tipo || g.tipo === 'ambos' || item.tipo === 'ambos'));
    const g = pickSetPiece(same, item);
    if (g) rows.push(`<tr><td>${esc(partName(pk))}</td><td><a class="link" data-gear="${pk}" data-n="${esc(g.nombre_en)}">${esc(wName(g))}</a></td></tr>`);
    else rows.push(`<tr><td>${esc(partName(pk))}</td><td class="note">—</td></tr>`);
  }
  return `<h3>${esc(T('set'))} «${esc(famName(item.familia))}»</h3><table>` + rows.join('') + '</table>' +
    `<div class="elemset setblk">${armorElemChips(item)}</div>`;
}

function showDetail(item) {
  if (!item) return;
  const tab = state.tab;
  const otherName = LANG === 'es' ? (item.nombre_en || '') : (item.nombre_es || '').trim();
  let h = `<h2>${esc(wName(item))}</h2>${otherName ? `<div class="en">${esc(otherName)}</div>` : ''}`;

  if (tab === 'armas') {
    const extra = [];
    if (item.recarga) extra.push([T('reload'), esc(tReload(item.recarga))]);
    if (item.retroceso) extra.push([T('recoil'), esc(tRecoil(item.retroceso))]);
    if (item.desvio) extra.push([T('drift'), esc(item.desvio)]);
    if (item.defensa) extra.push([T('defense_lbl'), item.defensa]);
    if (item.granadas) extra.push([T('grenades'), esc(item.granadas)]);
    if (item.frasco) extra.push([T('phial'), esc(item.frasco)]);
    if (item.notas_hora) extra.push([T('hour_notes'), esc(item.notas_hora)]);
    h += `<h3>${esc(T('stats'))}</h3>` + statTable([
      [T('rarity_lbl'), `<span class="rar ${RAR[item.rareza]}">${item.rareza}</span>`],
      [T('attack'), item.ataque], [T('affinity'), item.afinidad + '%'],
      [T('slots_lbl'), item.ranuras || '—'],
      [T('special'), elemHtml(item.especial)], ...extra]);
    const gl = gunLinesHtml(item, ALL_BY_EN, true);
    if (gl) h += `<h3>${esc(T('shoot'))}</h3>` + gl;
    const af = item.afilado || {};
    if (Object.keys(af).length) {
      h += `<h3>${esc(T('sharp'))}</h3>`;
      for (const [k, v] of Object.entries(af))
        h += `<div class="afrow"><span class="afl-tag">${k === '+0' ? esc(T('base')) : '+1'}</span>${sharpBars(v, 3)}</div>`;
    }
    if (item.creacion) h += `<h3>${esc(T('create'))}</h3>` + matsHtml(item.creacion);
    if (item.mejora) h += `<h3>${esc(T('upgrade'))}</h3>` + matsHtml(item.mejora);
    h += weaponTreeHtml(item);
  } else if (tab === 'armaduras') {
    const r = item.resistencias;
    const badges = [item.genero !== 'ambos' ? genderName(item.genero) : '', item.tipo !== 'ambos' ? htypeName(item.tipo) : '',
      item.variante === 'S' ? T('version_s') : item.variante || ''].filter(Boolean);
    if (badges.length) h += `<p class="note">${esc(badges.join(' · '))}</p>`;
    h += `<h3>${esc(T('defense'))}</h3>` + statTable([
      [T('rarity_lbl'), `<span class="rar ${RAR[item.rareza]}">${item.rareza}</span>`],
      [T('base_max'), `${item.defensa_base} / ${item.defensa_max}`],
      [T('gender'), esc(genderName(item.genero))], [T('style'), esc(htypeName(item.tipo))],
      [T('req_hr'), item.req_hr], [T('req_vill'), '★' + item.req_aldea]]);
    const EI = en => (window.ELEM_ICONS || {})[en] || '';
    h += `<h3>${esc(T('res'))}</h3>` + statTable([
      [EI('Fire') + ' ' + elemName('Fire'), r.fuego], [EI('Water') + ' ' + elemName('Water'), r.agua],
      [EI('Ice') + ' ' + elemName('Ice'), r.hielo],
      [EI('Thunder') + ' ' + elemName('Thunder'), r.trueno], [EI('Dragon') + ' ' + elemName('Dragon'), r.dragon]]);
    const soloMtx = armorSkillMatrixHtml(item, true);
    if (soloMtx) h += `<h3>${esc(T('skills_piece'))}</h3>` + soloMtx;
    else h += `<h3>${esc(T('skills'))}</h3>` + skillDetailTable(item.habilidades || []);
    h += armorSetHtml(item);
    if (item.materiales && item.materiales.length)
      h += `<h3>${esc(T('materials'))}</h3><table>` + item.materiales.map(m =>
        `<tr><td>${esc(LANG === 'es' ? m.material_es : m.material_en)}</td><td>×${m.cantidad}</td></tr>`).join('') + '</table>';
    if (item.nombre_ingame_es && item.nombre_ingame_es !== item.nombre_es && LANG === 'es')
      h += `<p class="note">${esc(T('ingame'))} «${esc(item.nombre_ingame_es)}»</p>`;
  } else if (tab === 'joyas') {
    h += `<h3>${esc(T('props'))}</h3>` + statTable([
      [T('rarity_lbl'), `<span class="rar ${RAR[item.rareza]}">${item.rareza}</span>`],
      [T('slots_lbl'), item.ranuras || '—'], [T('req_hr'), item.req_hr],
      [T('req7'), item.req_7estrellas ? T('yes') : T('no')]]);
    h += `<h3>${esc(T('skills'))}</h3>` + skillDetailTable(item.habilidades || []);
    if (item.materiales && item.materiales.length)
      h += `<h3>${esc(T('materials'))}</h3><table>` + item.materiales.map(m =>
        `<tr><td>${esc(LANG === 'es' ? m.material_es : m.material_en)}</td><td>×${m.cantidad}</td></tr>`).join('') + '</table>';
  } else if (tab === 'talismanes') {
    const skills = [item.habilidad_1, item.habilidad_2].filter(Boolean);
    h += `<h3>${esc(T('skills'))}</h3>` + skillDetailTable(skills);
    h += `<h3>${esc(T('props'))}</h3>` + statTable([[T('slots_lbl'), item.ranuras], [T('recruit_table'), item.tabla]]);
  } else if (tab === 'habilidades') {
    const info = SKILL_INFO[item.nombre_en];
    h = `<h2>${esc(skillLabel(item))}</h2><div class="en">${esc(LANG === 'es' ? item.nombre_en : item.nombre_es)}</div>`;
    if (info) {
      h += `<p class="desc">${esc(skillDesc(item.nombre_en) || info.descripcion || '')}</p>`;
      if (info.niveles && info.niveles.length)
        h += `<p class="note">${esc(T('activates'))} <b>${info.niveles[0]} ${esc(T('points_b'))}</b>`
          + (info.niveles.length > 1 ? ` · ${esc(T('levels'))}: ${info.niveles.join(' / ')} ${esc(T('points_b'))}` : '') + '</p>';
      if (info.orientativa) h += `<p class="note">${esc(T('orient'))}</p>`;
      const tags = [];
      if (info.tipo !== 'ambos') tags.push(T('only') + htypeName(info.tipo));
      if (info.categoria) tags.push(LANG === 'en' ? (info.categoria_en || info.categoria) : info.categoria);
      if (tags.length) h += `<p class="note">${esc(tags.join(' · '))}</p>`;
      const rel = skillRelated(item.nombre_en);
      h += `<h3>${esc(T('where'))}</h3>
        <p>${rel.gear.length} ${esc(T('pieces'))} · ${rel.jewels.length} ${esc(T('tab_jewels'))} · ${num(rel.charms)} ${esc(T('charms'))}</p>`;
      if (rel.gear.length)
        h += `<h3>${esc(T('tab_armors'))}</h3><table>` + rel.gear.map(g =>
          `<tr><td><a class="link" data-gear="${g.parte === 'cabeza' ? 'head' : g.parte === 'pecho' ? 'body' : g.parte === 'brazos' ? 'arms' : g.parte === 'cintura' ? 'waist' : 'legs'}" data-n="${esc(g.nombre_en)}">${esc(wName(g))}</a></td>
           <td class="sk">${g.habilidades.filter(x => x.nombre_en === item.nombre_en).map(x => chipHtml(x)).join(' ')}</td></tr>`).join('') + '</table>';
      if (rel.jewels.length)
        h += `<h3>${esc(T('tab_jewels'))}</h3><table>` + rel.jewels.map(g =>
          `<tr><td><a class="link" data-joya="${esc(g.nombre_es)}">${esc(wName(g))}</a></td>
           <td class="sk">${g.habilidades.filter(x => x.nombre_en === item.nombre_en).map(x => chipHtml(x)).join(' ')}</td></tr>`).join('') + '</table>';
      if (rel.charms)
        h += `<h3>${esc(T('tab_charms'))}</h3><p><a class="link" id="go-charms">${esc(T('view_charms'))} ${num(rel.charms)}</a></p>`;
    }
  }
  const wasHidden = $('#detail').hidden;
  $('#detail-body').innerHTML = h;
  $('#detail').hidden = false;
  document.body.classList.add('detail-open');
  if (wasHidden) { detailPushed = true; try { history.pushState({ mhp3: 'detail' }, ''); } catch (e) { /* entorno sin historial */ } }

  $('#detail-body').querySelectorAll('a.link[data-w], .tnode[data-w]').forEach(a => a.onclick = () => {
    const w = armasList().find(x => x.nombre_en === a.dataset.w || norm(x.nombre_es) === norm(a.dataset.w));
    if (w) selectByKey('w:' + w.nombre_en, null);
  });
  $('#detail-body').querySelectorAll('.chip').forEach(ch => ch.onclick = e => {
    e.stopPropagation();
    openSkillPop(ch.dataset.skill);
  });
  $('#detail-body').querySelectorAll('a.link[data-gear]').forEach(a => a.onclick = () => {
    const parte = a.dataset.gear, en = a.dataset.n;
    const item2 = (DB.armaduras[parte] || []).find(g => g.nombre_en === en);
    if (!item2) return;
    switchTab('armaduras', true);
    state.selected = item2; state.selectedKey = 'g:' + parte + ':' + en;
    render(); showDetail(item2);
  });
  $('#detail-body').querySelectorAll('a.link[data-joya]').forEach(a => a.onclick = () => {
    const item2 = DB.joyas.find(j => j.nombre_es === a.dataset.joya);
    if (!item2) return;
    switchTab('joyas', true);
    state.selected = item2; state.selectedKey = 'j:' + item2.nombre_es;
    render(); showDetail(item2);
  });
  const gc = $('#go-charms');
  if (gc) gc.onclick = () => {
    switchTab('talismanes');
    state.skill = item.nombre_en; state.points = 1;
    syncToolbar(); render();
  };
}

$('#close-detail').onclick = closeDetail;

/* ---------- controles ---------- */
function fillSelect(sel, options, placeholder) {
  sel.innerHTML = `<option value="">${placeholder}</option>` +
    options.map(o => {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(String(v))}">${esc(String(t))}</option>`;
    }).join('');
}
const SKILL_MAX = {};
function maxSkillPoints(tab, en) {
  const key = tab + '|' + en;
  if (key in SKILL_MAX) return SKILL_MAX[key];
  let mx = 0;
  const consider = arr => (arr || []).forEach(h => { if (h && h.nombre_en === en && h.puntos > mx) mx = h.puntos; });
  if (tab === 'armaduras') gearAll().forEach(g => consider(g.habilidades));
  else if (tab === 'joyas') DB.joyas.forEach(g => consider(g.habilidades));
  else if (tab === 'talismanes') DB.talismanes.forEach(c => consider([c.habilidad_1, c.habilidad_2]));
  return (SKILL_MAX[key] = mx);
}
function syncSkillPoints() {
  const ptsSel = $('#f-points');
  if (!state.skill) {
    ptsSel.innerHTML = `<option value="">${esc(T('points'))}</option>`;
    ptsSel.disabled = true;
    ptsSel.title = T('choose_skill_first');
    state.points = 0;
  } else {
    const mx = maxSkillPoints(state.tab, state.skill);
    ptsSel.innerHTML = `<option value="">${esc(T('points'))}</option>` +
      Array.from({ length: mx }, (_, i) => `<option value="${i + 1}">≥ ${i + 1} ${esc(T('pts'))}</option>`).join('');
    ptsSel.disabled = mx < 1;
    ptsSel.title = mx < 1 ? T('no_equip_skill') : '';
    if (state.points > mx) state.points = 0;
  }
  ptsSel.value = state.points || '';
}
function syncToolbar() {
  const tab = state.tab;
  $('#grp-btns').hidden = !(tab === 'armas' || tab === 'armaduras');
  $('#g-col').title = T('collapse_all');
  $('#g-exp').title = T('expand_all');
  const kindSel = $('#f-kind'), skillSel = $('#f-skill'), ptsSel = $('#f-points'),
        slotSel = $('#f-slots'), rarSel = $('#f-rarity');
  const noSkill = tab === 'armas' || tab === 'habilidades';
  skillSel.style.display = noSkill ? 'none' : '';
  ptsSel.style.display = noSkill ? 'none' : '';
  rarSel.style.display = tab === 'talismanes' ? 'none' : '';
  const hSel = $('#f-htype');
  hSel.style.display = tab === 'armaduras' ? '' : 'none';
  if (tab === 'armaduras') {
    fillSelect(hSel, [['espadachín', T('blademaster')], ['artillero', T('gunner_only')], ['', T('master_gunner')]], T('type'));
    hSel.value = state.htype;
  }
  if (tab === 'armas') {
    fillSelect(kindSel, WEAPON_TYPES.map(t => [t[0], wTypeLabel(t[0])]), T('type'));
  } else if (tab === 'armaduras') {
    fillSelect(kindSel, Object.keys(DB.armaduras).map(p => [p, partName(p)]), T('all_parts'));
  } else if (tab === 'joyas') {
    kindSel.innerHTML = `<option value="">${esc(T('jewels_only'))}</option>`;
  } else if (tab === 'talismanes') {
    fillSelect(kindSel, Array.from({ length: 12 }, (_, i) => [String(i + 1), T('table') + ' ' + (i + 1)]), T('all_tables'));
  } else {
    kindSel.innerHTML = `<option value="">${esc(T('skills_only'))}</option>`;
  }
  /* filtros de armas: elemento (iconos) y orden por ataque/afinidad/defensa */
  const ef = $('#f-elems'), sortSel = $('#f-sort');
  const showW = tab === 'armas';
  const showSort = tab === 'armas' || tab === 'armaduras';
  ef.hidden = !showW; ef.style.display = showW ? '' : 'none';
  sortSel.hidden = !showSort; sortSel.style.display = showSort ? '' : 'none';
  if (showW) {
    ef.innerHTML = ELEM_KEYS.map(en =>
      `<button type="button" class="efbtn${state.elem === en ? ' on' : ''}" data-e="${en}" title="${esc(elemName(en))}">${(window.ELEM_ICONS || {})[en] || ''}</button>`
    ).join('');
    ef.querySelectorAll('.efbtn').forEach(b => b.onclick = () => {
      state.elem = state.elem === b.dataset.e ? '' : b.dataset.e;
      ef.querySelectorAll('.efbtn').forEach(x => x.classList.toggle('on', x.dataset.e === state.elem));
      state.shown = PAGE;
      render();
    });
  }
  if (showSort) {
    fillSelect(sortSel, tab === 'armas'
      ? [
          ['atk-desc', `${T('attack')} · ${T('hi_first')}`], ['atk-asc', `${T('attack')} · ${T('lo_first')}`],
          ['aff-desc', `${T('affinity')} · ${T('hi_first')}`], ['aff-asc', `${T('affinity')} · ${T('lo_first')}`],
        ]
      : [
          ['def-desc', `${T('defense')} · ${T('hi_first')}`], ['def-asc', `${T('defense')} · ${T('lo_first')}`],
        ], T('sort'));
    sortSel.value = state.sort;
  }
  const skNames = LANG === 'es' ? SKILL_NAMES : SKILL_NAMES_EN;
  $('#dl-skills').innerHTML = skNames.map(n => `<option value="${esc(n)}">`).join('');
  syncSkillPoints();
  fillSelect(slotSel, Array.from({ length: 3 }, (_, i) => [i + 1, `${T('slots')} ≥ ${i + 1}`]), T('slots'));
  fillSelect(rarSel, Array.from({ length: 7 }, (_, i) => [i + 1, `${T('rarity')} ≥ ${i + 1}`]), T('rarity'));
  kindSel.value = state.kind;
  ptsSel.value = state.points || ''; slotSel.value = state.slots || ''; rarSel.value = state.rarity || '';
}

$('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
let debounce;
$('#q').oninput = e => {
  clearTimeout(debounce);
  debounce = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); state.shown = PAGE; render(); }, 150);
};
$('#f-kind').onchange = e => { state.kind = e.target.value; state.shown = PAGE; render(); };
$('#f-htype').onchange = e => { state.htype = e.target.value; state.shown = PAGE; render(); };
let skillDebounce;
$('#f-skill').oninput = e => {
  clearTimeout(skillDebounce);
  skillDebounce = setTimeout(() => {
    const v = e.target.value.trim().toLowerCase();
    const names = LANG === 'es' ? SKILL_NAMES : SKILL_NAMES_EN;
    // solo match EXACTO habilita el filtro de puntos; nunca se reescribe lo escrito
    const exact = !v ? '' : (names.find(n => n.toLowerCase() === v) || '');
    state.skillQ = v;
    state.skill = exact ? (LANG === 'es' ? (EN_FROM_ES[exact] || '') : exact) : '';
    if (state.skill) syncSkillPoints(); else { $('#f-points').disabled = true; $('#f-points').innerHTML = `<option value="">${esc(T('points'))}</option>`; state.points = 0; }
    state.shown = PAGE;
    render();
  }, 150);
};
$('#f-points').onchange = e => { state.points = +e.target.value || 0; state.shown = PAGE; render(); };
$('#f-slots').onchange = e => { state.slots = +e.target.value || 0; state.shown = PAGE; render(); };
$('#f-rarity').onchange = e => { state.rarity = +e.target.value || 0; state.shown = PAGE; render(); };
$('#f-sort').onchange = e => { state.sort = e.target.value; state.shown = PAGE; render(); };
$('#g-col').onclick = () => { state.allOpen = false; render(); };
$('#g-exp').onclick = () => { state.allOpen = true; render(); };
$('#more').onclick = () => { state.shown += PAGE; render(); };

/* ---------- persistencia de ajustes (localStorage) ---------- */
const CFG_KEY = 'mhp3-cfg';
const CFG_TABS = ['armas', 'armaduras', 'joyas', 'talismanes', 'habilidades'];
function loadCfg() {
  let c = null;
  try { c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); } catch (e) { return; }
  if (!c || typeof c !== 'object') return;
  if (CFG_TABS.includes(c.tab)) state.tab = c.tab;
  if (typeof c.htype === 'string' && ['', 'espadachín', 'artillero'].includes(c.htype)) state.htype = c.htype;
  for (const k of ['points', 'slots', 'rarity'])
    if (Number.isFinite(c[k]) && c[k] >= 0) state[k] = c[k] | 0;
  if (ELEM_KEYS.includes(c.elem)) state.elem = c.elem; else state.elem = '';
  if (['atk-desc', 'atk-asc', 'aff-desc', 'aff-asc', 'def-desc', 'def-asc'].includes(c.sort)) state.sort = c.sort; else state.sort = '';
  const kindOk =
    state.tab === 'armas' ? (!c.kind || WEAPON_TYPES.some(t => t[0] === c.kind)) :
    state.tab === 'armaduras' ? (!c.kind || !!DB.armaduras[c.kind]) :
    state.tab === 'talismanes' ? (!c.kind || /^(?:[1-9]|1[0-2])$/.test(c.kind)) : false;
  state.kind = kindOk ? (c.kind || '') : '';
  state.allOpen = typeof c.allOpen === 'boolean' ? c.allOpen : null;
  if (c.open && typeof c.open === 'object') state.open = c.open;
}
function saveCfg() {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify({
      tab: state.tab, kind: state.kind, htype: state.htype,
      points: state.points, slots: state.slots, rarity: state.rarity,
      elem: state.elem, sort: state.sort,
      allOpen: state.allOpen, open: state.open,
    }));
  } catch (e) { /* almacenamiento lleno o no disponible */ }
}

/* ---------- idioma ---------- */
function applyLang() {
  document.documentElement.lang = LANG;
  document.title = T('title');
  const md = $('#meta-desc');
  if (md) md.content = LANG === 'es'
    ? 'Base de datos de Monster Hunter Portable 3rd: armas, armaduras, joyas, talismanes y habilidades en español e inglés.'
    : 'Monster Hunter Portable 3rd database: weapons, armor, jewels, charms and skills in English and Spanish.';
  $('#h1a').textContent = T('title_a');
  $('#h1b').textContent = T('title_b');
  $('#tag').textContent = T('tag');
  const ld = $('#ld-txt'); if (ld) ld.textContent = T('loading');
  const tabs = [['armas', T('tab_weapons')], ['armaduras', T('tab_armors')], ['joyas', T('tab_jewels')],
    ['talismanes', T('tab_charms')], ['habilidades', T('tab_skills')]];
  for (const [id, txt] of tabs) $(`#tabs button[data-tab="${id}"]`).textContent = txt;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
  $('#q').placeholder = T('search');
  $('#f-skill').placeholder = T('any_skill');
  $('#empty').textContent = T('no_results');
  $('#more').textContent = T('more');
  $('#close-detail').title = T('close');
  document.querySelectorAll('#langsw button').forEach(b => b.classList.toggle('on', b.dataset.lang === LANG));
  syncToolbar();
  render();
  if (state.selected) showDetail(state.selected);
}
document.querySelectorAll('#langsw button').forEach(b => {
  b.onclick = () => {
    if (b.dataset.lang === LANG) return;
    LANG = b.dataset.lang;
    localStorage.setItem('mhp3-lang', LANG);
    applyLang();
  };
});

/* ---------- cierre de la ventana de habilidad ---------- */
$('#sp-close').onclick = closeSkillPop;
$('#skill-pop').onclick = e => { if (e.target.id === 'skill-pop') closeSkillPop(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSkillPop(); });

/* ---------- splash de carga ---------- */
function hideLoader() {
  const l = $('#loader');
  if (!l) return;
  l.classList.add('done');
  setTimeout(() => l.remove(), 400);
}

/* ---------- móvil: swipe horizontal para cambiar de pestaña ---------- */
const TAB_ORDER = ['armas', 'armaduras', 'joyas', 'talismanes', 'habilidades'];
(() => {
  let x0 = 0, y0 = 0, on = false;
  const zone = document.querySelector('main');
  zone.addEventListener('touchstart', e => {
    if (!matchMedia('(max-width: 760px)').matches) return;
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; on = true;
  }, { passive: true });
  zone.addEventListener('touchend', e => {
    if (!on) return; on = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) < 64 || Math.abs(dy) > Math.abs(dx)) return;
    const i = TAB_ORDER.indexOf(state.tab);
    const ni = dx < 0 ? i + 1 : i - 1;
    if (ni < 0 || ni >= TAB_ORDER.length) return;
    switchTab(TAB_ORDER[ni]);
    const list = $('#list');
    list.classList.remove('slide-l', 'slide-r');
    void list.offsetWidth;
    list.classList.add(dx < 0 ? 'slide-l' : 'slide-r');
  }, { passive: true });
})();

loadCfg();
applyLang();
hideLoader();