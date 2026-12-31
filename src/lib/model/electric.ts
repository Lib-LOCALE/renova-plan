import { catalogEntry, itemElevation, shapeOf } from './catalog';
import { boxCorners, pointInPolygon, polygonArea, projectOnWall, rotatePoint } from './geometry';
import type { Item, Phase, Project, Pt, Room } from './types';
import { visibleIn } from './types';

/*
 * Contrôle d'un logement neuf ou refait à neuf d'après la NF C 15-100 (amendement 5) et l'arrêté du
 * 24 mars 1982 pour l'air. C'est une aide au dessin : elle ne remplace ni l'électricien ni le Consuel.
 */

export type RoomUse = 'living' | 'open' | 'kitchen' | 'bedroom' | 'bath' | 'wc' | 'hall' | 'other' | 'annex';

/** Usage d'une pièce d'après son nom, en français ou en anglais. */
export function roomUse(name: string): RoomUse {
  const s = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const has = (r: RegExp) => r.test(s);
  if (has(/\b(garage|cave|grenier|combles|comble|abri|carport|atelier|remise|local|terrasse|balcon|loggia|cellar|attic|shed|workshop)\b/)) return 'annex';
  const kitchen = has(/cuisin|kitchen/);
  const living = has(/sejour|salon|salle a manger|piece de vie|piece a vivre|living|lounge|dining/);
  if (kitchen) return living || has(/ouverte|open/) ? 'open' : 'kitchen';
  if (living) return 'living';
  if (has(/bain|\bsdb\b|\bsde\b|salle d.?eau|douche|bath|shower/)) return 'bath';
  if (has(/\bwc\b|toilet|cabinet/)) return 'wc';
  if (has(/chambre|bedroom|suite|dortoir|bebe|nursery|studio/)) return 'bedroom';
  if (has(/entree|couloir|degagement|palier|hall|escalier|circulation|corridor|landing/)) return 'hall';
  return 'other';
}

const SOCKETS: Record<string, number> = {
  'elec-prise': 1, 'elec-prise-double': 2, 'elec-prise-triple': 3, 'elec-prise-quadruple': 4, 'elec-prise-plan': 2,
  'elec-prise-plan-angle': 3, 'elec-prise-escamotable': 3, 'elec-prise-usb': 1, 'elec-prise-ip44': 1,
};
const SWITCHES = new Set(['elec-inter', 'elec-inter-double', 'elec-va-et-vient', 'elec-inter-temoin', 'elec-inter-detecteur', 'elec-variateur']);
const LAMPS = new Set(['elec-applique', 'elec-plafonnier', 'elec-suspension', 'elec-rail-spots', 'elec-spot', 'ext-borne-lum']);

export const socketsOf = (kind: string) => SOCKETS[kind] ?? 0;
export const isSwitch = (kind: string) => SWITCHES.has(kind);
/** Lumière reliée à un interrupteur : une lampe à poser se branche sur une prise. */
export const isFixedLamp = (kind: string) => LAMPS.has(kind);

export type Load = 'cook' | 'oven' | 'dishwasher' | 'washer' | 'dryer' | 'freezer' | 'tank' | 'heating' | 'cooling' | 'boiler' | 'car' | 'vent' | 'shutter';

/** Appareils qui demandent leur propre circuit. */
export function loadsOf(kind: string): Load[] {
  if (kind === 'laundry-tower') return ['washer', 'dryer'];
  if (/^(seche-linge|dryer)/.test(kind)) return ['dryer'];
  if (/^congelateur/.test(kind)) return ['freezer'];
  if (/^lv-integrable/.test(kind)) return ['dishwasher'];
  if (/^radiateur-elec|^sdb-seche-serv/.test(kind)) return ['heating'];
  if (/^cui-plaque-gaz/.test(kind)) return [];
  const s = shapeOf(kind);
  if (/^(hob|cui-plaque|cui-cuisiniere|x-cuisiniere)/.test(s)) return ['cook'];
  if (['cui-bas-four-60', 'cui-col-four-60', 'cui-demi-col-60'].includes(s)) return ['oven'];
  if (/^cui-lv/.test(s)) return ['dishwasher'];
  if (/^(washer|x-lave-linge)/.test(s)) return ['washer'];
  if (/^x-ballon/.test(s)) return ['tank'];
  if (s === 'x-chaudiere') return ['boiler'];
  if (s === 'outdoor-unit') return ['cooling'];
  if (s === 'elec-borne-irve') return ['car'];
  if (s === 'elec-vmc') return ['vent'];
  if (s === 'elec-volet') return ['shutter'];
  return [];
}

/** Puissance d'un chauffage électrique, lue dans la fiche de l'article. */
function wattsOf(it: Item) {
  const e = catalogEntry(it.kind);
  return Number(/(\d{3,4}) ?W/.exec(`${it.label ?? ''} ${e.note ?? ''} ${e.label}`)?.[1] ?? (it.kind.startsWith('sdb-') ? 500 : 1500));
}

/** Point d'usage : un appareillage posé au mur compte pour la pièce qu'il regarde. */
const facing = (it: Item): Pt => {
  const f = rotatePoint({ x: 0, y: it.d / 2 + 0.05 }, { x: 0, y: 0 }, it.rotation);
  return catalogEntry(it.kind).mount === 'wall' ? { x: it.x + f.x, y: it.y + f.y } : { x: it.x, y: it.y };
};

export function itemRoom(p: Project, it: Item, phase: Phase): Room | undefined {
  const at = facing(it);
  return p.rooms.find((r) => r.level === it.level && visibleIn(r.status, phase) && pointInPolygon(at, r.points));
}

export interface Link {
  from: Item;
  to: Item;
  /** Liaison choisie à la main, au lieu de toutes les lampes de la pièce. */
  chosen: boolean;
}

/** Lampes commandées par chaque interrupteur : celles de sa pièce, sauf choix contraire. */
export function switchLinks(p: Project, phase: Phase): Link[] {
  const items = p.items.filter((i) => visibleIn(i.status, phase));
  const lamps = items.filter((i) => isFixedLamp(i.kind));
  const room = new Map(lamps.map((l) => [l.id, itemRoom(p, l, phase)?.id]));
  const taken = new Set(items.flatMap((i) => (isSwitch(i.kind) && i.controls) || []));
  return items.filter((i) => isSwitch(i.kind)).flatMap((from): Link[] => {
    if (from.controls) return lamps.filter((l) => from.controls!.includes(l.id)).map((to) => ({ from, to, chosen: true }));
    const mine = itemRoom(p, from, phase)?.id;
    return mine ? lamps.filter((l) => room.get(l.id) === mine && !taken.has(l.id)).map((to) => ({ from, to, chosen: false })) : [];
  });
}

/** Ajoute ou retire une lampe d'un interrupteur, en partant de ce qu'il commande déjà. */
export function toggleControl(p: Project, switchId: string, lampId: string, phase: Phase) {
  const s = p.items.find((i) => i.id === switchId);
  if (!s) return;
  const now = switchLinks(p, phase).filter((l) => l.from.id === switchId).map((l) => l.to.id);
  s.controls = now.includes(lampId) ? now.filter((id) => id !== lampId) : [...now, lampId];
}

export type CircuitKind = Load | 'light' | 'socket' | 'counter';

export interface Circuit {
  id: string;
  kind: CircuitKind;
  /** Pièces desservies. */
  rooms: string[];
  items: string[];
  /** Points de lumière ou prises. */
  points: number;
  section: number;
  breaker: number;
}

export interface Differential {
  type: 'A' | 'AC';
  rating: number;
  circuits: Circuit[];
}

export interface Board {
  groups: Differential[];
  /** Emplacements du tableau, réserve de 20 % comprise. */
  modules: number;
  rows: number;
}

/** Section du câble et calibre du disjoncteur. */
const SPEC: Record<CircuitKind, [number, number]> = {
  light: [1.5, 16], socket: [2.5, 20], counter: [2.5, 20], cook: [6, 32], oven: [2.5, 20], dishwasher: [2.5, 20], washer: [2.5, 20],
  dryer: [2.5, 20], freezer: [2.5, 20], tank: [2.5, 20], heating: [2.5, 20], cooling: [2.5, 20], boiler: [1.5, 16], car: [10, 40], vent: [1.5, 2], shutter: [1.5, 16],
};
/** Nombre de points admis sur un circuit partagé. */
const LIMIT = { light: 8, socket: 12, counter: 6 };
const HEAT_LIMIT = 4500;

export function circuits(p: Project, phase: Phase): Circuit[] {
  const out: Circuit[] = [];
  const open = (kind: CircuitKind): Circuit => {
    const c: Circuit = { id: `${kind}-${out.filter((x) => x.kind === kind).length + 1}`, kind, rooms: [], items: [], points: 0, section: SPEC[kind][0], breaker: SPEC[kind][1] };
    out.push(c);
    return c;
  };
  const put = (c: Circuit, room: Room | undefined, ids: string[], points: number) => {
    if (room && !c.rooms.includes(room.name)) c.rooms.push(room.name);
    for (const id of ids) if (!c.items.includes(id)) c.items.push(id);
    c.points += points;
  };
  // Étage par étage, pièce par pièce : un circuit dessert des pièces voisines.
  const order = new Map(p.rooms.map((r, i) => [r.id, i + 1]));
  const floor = new Map(p.levels.map((l, i) => [l.id, i * 1000]));
  const items = p.items
    .filter((i) => visibleIn(i.status, phase))
    .map((it) => ({ it, room: itemRoom(p, it, phase) }))
    .sort((a, b) => (floor.get(a.it.level) ?? 0) + (order.get(a.room?.id ?? '') ?? 999) - (floor.get(b.it.level) ?? 0) - (order.get(b.room?.id ?? '') ?? 999));

  // Les spots d'une pièce forment un seul point de lumière.
  const lights = new Map<string, { room?: Room; ids: string[] }>();
  for (const { it, room } of items) {
    if (!isFixedLamp(it.kind)) continue;
    const key = it.kind === 'elec-spot' && room ? `spots-${room.id}` : it.id;
    const g = lights.get(key) ?? { room, ids: [] };
    g.ids.push(it.id);
    lights.set(key, g);
  }
  const area = p.rooms.filter((r) => visibleIn(r.status, phase)).reduce((s, r) => s + polygonArea(r.points), 0);
  const count = lights.size && Math.max(area > 35 && lights.size > 1 ? 2 : 1, Math.ceil(lights.size / LIMIT.light));
  [...lights.values()].forEach((g, i) => {
    const n = Math.floor((i * count) / lights.size);
    const c = out.filter((x) => x.kind === 'light')[n] ?? open('light');
    put(c, g.room, g.ids, 1);
  });

  const share = (kind: 'socket' | 'counter', it: Item, room: Room | undefined, n: number) => {
    let left = n;
    while (left > 0) {
      let c = out.filter((x) => x.kind === kind).at(-1);
      // Une prise multiple reste entière sur son circuit.
      if (!c || c.points + Math.min(left, LIMIT[kind]) > LIMIT[kind]) c = open(kind);
      const k = Math.min(left, LIMIT[kind]);
      put(c, room, [it.id], k);
      left -= k;
    }
  };
  for (const { it, room } of items) {
    const n = socketsOf(it.kind);
    const use = room && roomUse(room.name);
    if (n) share(use === 'kitchen' || (use === 'open' && isCounterSocket(it)) ? 'counter' : 'socket', it, room, n);
  }
  let heat: Circuit | undefined;
  let watts = 0;
  for (const { it, room } of items) {
    for (const load of loadsOf(it.kind)) {
      if (load === 'heating') {
        const w = wattsOf(it);
        if (!heat || watts + w > HEAT_LIMIT) {
          heat = open('heating');
          watts = 0;
        }
        watts += w;
        put(heat, room, [it.id], 1);
      } else if (load === 'vent' || load === 'shutter') put(out.find((c) => c.kind === load) ?? open(load), room, [it.id], 1);
      else put(open(load), room, [it.id], 1);
    }
  }
  return out;
}

/** Répartit les circuits sous les interrupteurs différentiels : 8 au plus, prises et lumières jamais toutes au même endroit. */
export function board(p: Project, phase: Phase): Board {
  const all = circuits(p, phase);
  if (!all.length) return { groups: [], modules: 0, rows: 0 };
  const cars = all.filter((c) => c.kind === 'car');
  const strict = all.filter((c) => c.kind === 'cook' || c.kind === 'washer');
  const rest = all.filter((c) => !cars.includes(c) && !strict.includes(c));
  const typeA = Math.max(1, Math.ceil(strict.length / 8));
  const n = Math.max(typeA + 1, Math.ceil((strict.length + rest.length) / 8));
  const groups: Differential[] = Array.from({ length: n }, (_, i) => ({ type: i < typeA ? 'A' : 'AC', rating: 40, circuits: [] }));
  strict.forEach((c, i) => groups[Math.floor(i / 8)].circuits.push(c));
  for (const c of rest) {
    const same = (g: Differential) => g.circuits.filter((x) => x.kind === c.kind || (x.kind === 'counter' && c.kind === 'socket')).length;
    const free = groups.filter((g) => g.circuits.length < 8).sort((a, b) => same(a) - same(b) || a.circuits.length - b.circuits.length);
    free[0].circuits.push(c);
  }
  for (const g of groups) {
    const full = g.circuits.filter((c) => c.kind === 'heating' || c.kind === 'tank').reduce((s, c) => s + c.breaker, 0);
    const half = g.circuits.filter((c) => c.kind !== 'heating' && c.kind !== 'tank').reduce((s, c) => s + c.breaker, 0) / 2;
    g.rating = full + half <= 40 ? 40 : 63;
  }
  // Une voiture garde sa propre protection.
  for (const c of cars) groups.push({ type: 'A', rating: 40, circuits: [c] });
  const kept = groups.filter((g) => g.circuits.length);
  // Un différentiel prend deux emplacements, un disjoncteur un seul.
  const modules = Math.ceil(kept.reduce((s, g) => s + 2 + g.circuits.length, 0) * 1.2);
  return { groups: kept, modules, rows: Math.ceil(modules / 13) };
}

const isCounterSocket = (it: Item) => itemElevation(it) >= 0.85 && itemElevation(it) < 1.6;

export type CheckKind = 'sockets' | 'counter' | 'light' | 'switch' | 'rj45' | 'vent' | 'cook' | 'panel' | 'door-light';

export interface Check {
  kind: CheckKind;
  have: number;
  need: number;
  /** Article qui comble le manque. */
  add: string;
  /** Débit d'air à extraire, en m³/h. */
  flow?: number;
}

export interface RoomCheck {
  room: Room;
  use: RoomUse;
  checks: Check[];
}

export type AlertKind = 'volume' | 'low' | 'high' | 'over-hob' | 'panel-bath';

export interface Alert {
  item: Item;
  kind: AlertKind;
  /** Volume de la salle d'eau où se trouve l'appareil. */
  volume?: 1 | 2;
}

export interface Report {
  rooms: RoomCheck[];
  home: Check[];
  alerts: Alert[];
  /** Points qui manquent ou qui sont mal placés. */
  todo: number;
  done: number;
}

export const isMet = (c: Check) => c.have >= c.need;

/** Baignoire ou douche. */
const isTub = (kind: string) => /^(bathtub|shower|sdb-bac|sdb-italienne|sdb-cabine|sdb-baignoire|x-baignoire)/.test(shapeOf(kind));

function toPolygon(q: Pt, pts: Pt[]) {
  if (pointInPolygon(q, pts)) return 0;
  return Math.min(...pts.map((a, i) => projectOnWall({ a, b: pts[(i + 1) % pts.length] }, q).distance));
}

/** Volume 1 au-dessus de la baignoire, volume 2 à moins de 60 cm ; rien au-dessus de 2,25 m. */
export function bathVolume(tubs: Item[], it: Item): 1 | 2 | null {
  if (itemElevation(it) >= 2.25) return null;
  let best: 1 | 2 | null = null;
  for (const tub of tubs) {
    const pts = [{ x: it.x, y: it.y }, ...boxCorners(it)];
    let d = Math.min(...pts.map((q) => toPolygon(q, boxCorners(tub))));
    if (shapeOf(tub.kind).startsWith('sdb-italienne')) {
      // Sans receveur, le volume 1 suit la pomme de douche sur 1,20 m.
      const head = rotatePoint({ x: tub.x, y: tub.y - tub.d / 2 }, tub, tub.rotation);
      d = Math.min(d, Math.max(0, Math.min(...pts.map((q) => Math.hypot(q.x - head.x, q.y - head.y))) - 1.2));
    }
    if (d < 0.005) return 1;
    if (d < 0.6) best = 2;
  }
  return best;
}

function volumeAlert(it: Item, volume: 1 | 2): boolean {
  if (it.kind === 'elec-spot' || it.kind === 'elec-vmc') return false;
  const loads = loadsOf(it.kind);
  // Un ballon horizontal posé haut est admis au-dessus de la baignoire ; chauffage et lampe protégés, à moins de 60 cm.
  if (loads.includes('tank')) return volume === 1 && !(shapeOf(it.kind) === 'x-ballon-h' && itemElevation(it) >= 1.7);
  if (loads.includes('heating') || isFixedLamp(it.kind)) return volume === 1;
  return socketsOf(it.kind) > 0 || isSwitch(it.kind) || ['elec-prise-32a', 'elec-volet', 'elec-rj45', 'elec-tv', 'elec-thermostat', 'elec-sortie-cable'].includes(it.kind) || loads.some((l) => ['washer', 'dryer', 'boiler'].includes(l));
}

const KITCHEN_FLOW = [75, 90, 105, 120, 135];

export function electricReport(p: Project, phase: Phase): Report {
  const items = p.items.filter((i) => visibleIn(i.status, phase));
  const rooms = p.rooms.filter((r) => visibleIn(r.status, phase));
  const where = new Map(items.map((i) => [i.id, itemRoom(p, i, phase)?.id]));
  const links = switchLinks(p, phase);
  const uses = rooms.map((r) => roomUse(r.name));
  const main = Math.max(1, uses.filter((u) => ['living', 'open', 'bedroom'].includes(u)).length);
  const wcs = uses.filter((u) => u === 'wc').length;
  const doors = (r: Room) =>
    p.openings.filter((o) => {
      const w = p.walls.find((x) => x.id === o.wall);
      if (!w || w.level !== r.level || !visibleIn(o.status, phase) || o.sill > 0.1) return false;
      const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y) || 1;
      const q = { x: w.a.x + ((w.b.x - w.a.x) * o.offset) / len, y: w.a.y + ((w.b.y - w.a.y) * o.offset) / len };
      return toPolygon(q, r.points) <= w.thickness / 2 + 0.06;
    }).length;

  const report: RoomCheck[] = rooms.map((room, i) => {
    const use = uses[i];
    const area = polygonArea(room.points);
    const mine = items.filter((it) => where.get(it.id) === room.id);
    const sum = (f: (it: Item) => number) => mine.reduce((s, it) => s + f(it), 0);
    const checks: Check[] = [];
    const need = (kind: CheckKind, have: number, n: number, add: string, flow?: number) => n > 0 && checks.push({ kind, have, need: n, add, ...(flow ? { flow } : {}) });

    const small = use === 'kitchen' && area <= 4;
    const lounge = (a: number) => (a >= 28 ? 7 : 5);
    const sockets =
      use === 'living' ? lounge(area) : use === 'open' ? lounge(area - 8) + 6 : use === 'kitchen' ? (small ? 3 : 6) : use === 'bedroom' ? 3 : use === 'wc' || use === 'annex' ? 0 : area > 4 ? 1 : 0;
    need('sockets', sum((it) => socketsOf(it.kind)), sockets, use === 'bath' ? 'elec-prise-ip44' : 'elec-prise-double');
    if ((use === 'kitchen' && !small) || use === 'open') need('counter', sum((it) => (isCounterSocket(it) ? socketsOf(it.kind) : 0)), 4, 'elec-prise-plan');
    const lamps = mine.filter((it) => isFixedLamp(it.kind));
    if (use !== 'annex') {
      need('light', lamps.length, 1, use === 'bath' ? 'elec-spot' : 'elec-plafonnier');
      const switches = new Set(links.filter((l) => where.get(l.to.id) === room.id).map((l) => l.from));
      const auto = [...switches].some((s) => s.kind === 'elec-inter-detecteur');
      // Un passage se traverse : il s'allume des deux côtés, ou tout seul.
      need('switch', switches.size, use === 'hall' && !auto ? Math.min(2, Math.max(1, doors(room))) : 1, use === 'hall' ? 'elec-va-et-vient' : 'elec-inter');
    }
    if (use === 'living' || use === 'open') need('rj45', mine.filter((it) => it.kind === 'elec-rj45').length, 2, 'elec-rj45');
    if (mine.some((it) => loadsOf(it.kind).includes('cook'))) need('cook', mine.filter((it) => it.kind === 'elec-prise-32a' || it.kind === 'elec-sortie-cable').length, 1, 'elec-prise-32a');
    const flow = use === 'kitchen' || use === 'open' ? KITCHEN_FLOW[Math.min(main, 5) - 1] : use === 'bath' ? (main >= 3 ? 30 : 15) : use === 'wc' ? (wcs === 1 && main >= 4 ? 30 : 15) : 0;
    if (flow) need('vent', mine.filter((it) => it.kind === 'elec-vmc').length, 1, 'elec-vmc', flow);
    return { room, use, checks };
  });

  const home: Check[] = [];
  if (rooms.length) {
    home.push({ kind: 'panel', have: items.filter((i) => i.kind === 'panel').length, need: 1, add: 'panel' });
    home.push({ kind: 'rj45', have: items.filter((i) => i.kind === 'elec-rj45').length, need: main === 1 ? 2 : main === 2 ? 3 : 4, add: 'elec-rj45' });
    const entries = p.openings.filter((o) => o.kind === 'entry-door' && visibleIn(o.status, phase));
    const lit = entries.filter((o) => {
      const w = p.walls.find((x) => x.id === o.wall);
      if (!w) return true;
      const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y) || 1;
      const q = { x: w.a.x + ((w.b.x - w.a.x) * o.offset) / len, y: w.a.y + ((w.b.y - w.a.y) * o.offset) / len };
      return items.some((i) => i.level === w.level && isFixedLamp(i.kind) && !where.get(i.id) && Math.hypot(i.x - q.x, i.y - q.y) < 2.5);
    });
    if (entries.length) home.push({ kind: 'door-light', have: lit.length, need: entries.length, add: 'elec-applique' });
  }

  const alerts: Alert[] = [];
  for (const it of items) {
    const h = itemElevation(it);
    const room = where.get(it.id);
    const tubs = room ? items.filter((t) => where.get(t.id) === room && isTub(t.kind)) : [];
    const volume = tubs.length && it.kind !== 'panel' ? bathVolume(tubs, it) : null;
    if (it.kind === 'panel' && room && uses[rooms.findIndex((r) => r.id === room)] === 'bath') alerts.push({ item: it, kind: 'panel-bath' });
    else if (volume && !isTub(it.kind) && volumeAlert(it, volume)) alerts.push({ item: it, kind: 'volume', volume });
    else if (socketsOf(it.kind) || isSwitch(it.kind)) {
      const sw = isSwitch(it.kind);
      const hob = !sw && h > 0.85 && h < 1.75 && items.some((k) => k.level === it.level && loadsOf(k.kind).includes('cook') && toPolygon(it, boxCorners(k)) < 0.1);
      // Une prise à 1,80 m ou plus alimente une hotte.
      if (hob) alerts.push({ item: it, kind: 'over-hob' });
      else if (h < (sw ? 0.9 : 0.05) - 1e-6) alerts.push({ item: it, kind: 'low' });
      else if (h > 1.3 + 1e-6 && (sw || h < 1.8 - 1e-6)) alerts.push({ item: it, kind: 'high' });
    }
  }
  const lines = [...home, ...report.flatMap((r) => r.checks)];
  const missing = lines.filter((c) => !isMet(c)).length;
  return { rooms: report.filter((r) => r.checks.length), home, alerts, todo: missing + alerts.length, done: lines.length - missing };
}

export const CIRCUIT_LABEL: Record<CircuitKind, string> = {
  light: 'Lumière', socket: 'Prises', counter: 'Prises cuisine', cook: 'Plaque', oven: 'Four', dishwasher: 'Lave-vaisselle',
  washer: 'Lave-linge', dryer: 'Sèche-linge', freezer: 'Congélateur', tank: 'Ballon', heating: 'Chauffage', cooling: 'Climatisation',
  boiler: 'Chaudière', car: 'Borne voiture', vent: 'VMC', shutter: 'Volets',
};

const csvCell = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;

/** Tableau électrique indicatif en CSV (Excel français, point-virgule). */
export function boardCsv(p: Project, phase: Phase, tr: (s: string) => string = (s) => s): string {
  const head = [tr('Rangée'), tr('Différentiel'), tr('Circuit'), tr('Calibre (A)'), tr('Câble (mm²)'), tr('Points'), tr('Pièces')];
  const rows: string[] = [head.map(csvCell).join(';')];
  board(p, phase).groups.forEach((g, i) => {
    const diff = `${g.rating} A · 30 mA · ${g.type}`;
    for (const c of g.circuits) {
      rows.push([i + 1, diff, tr(CIRCUIT_LABEL[c.kind]), c.breaker, String(c.section).replace('.', ','), c.points, c.rooms.join(', ')].map(csvCell).join(';'));
    }
  });
  return '\ufeff' + rows.join('\r\n');
}
