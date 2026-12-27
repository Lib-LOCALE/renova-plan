import { catalogEntry, isElectrical, isOutdoorWall, itemElevation, WALL_DEFAULTS } from './catalog';
import { add, bounds, boxCorners, centroid, dist, mul, pointInPolygon, projectOnWall, wallLength, wallPolygon } from './geometry';
import { builtPoints } from './ops';
import type { Item, Phase, Project, Pt, Wall } from './types';
import { visibleIn } from './types';

export type Season = 'summer' | 'mid' | 'winter';
export type Compass = 'N' | 'E' | 'S' | 'O';

/** Déclinaison du soleil et heure légale (France) du midi solaire. */
const SEASONS: Record<Season, { tilt: number; noon: number }> = {
  summer: { tilt: 23.44, noon: 13.85 },
  mid: { tilt: 0, noon: 12.95 },
  winter: { tilt: -23.44, noon: 12.8 },
};
/** Milieu de la France, quand aucune parcelle n'a été recherchée. */
export const DEFAULT_LATITUDE = 46.6;
const RAD = Math.PI / 180;
/** Au ras de l'horizon, l'ombre dessinée s'arrête à six fois la hauteur. */
export const MAX_STRETCH = 6;

export interface Sun {
  /** Degrés depuis le nord vrai, dans le sens des aiguilles d'une montre. */
  azimuth: number;
  altitude: number;
  /** Direction du soleil sur le plan (x vers la droite, y vers le bas). */
  dir: Pt;
  /** Longueur de l'ombre d'un objet de 1 m, plafonnée au ras de l'horizon. */
  stretch: number;
}

const latitudeOf = (p: Project) => Math.max(-65, Math.min(65, p.latitude ?? DEFAULT_LATITUDE));

/** Direction sur le plan d'un azimut vrai, nord du projet compris. */
export function planDir(p: Project, azimuth: number): Pt {
  const a = (azimuth + p.north) * RAD;
  return { x: Math.sin(a), y: -Math.cos(a) };
}

export function sunAt(p: Project, season: Season, hour: number): Sun {
  const { tilt, noon } = SEASONS[season];
  const lat = latitudeOf(p) * RAD;
  const dec = tilt * RAD;
  const h = (hour - noon) * 15 * RAD;
  const altitude = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h)) / RAD;
  const az = Math.atan2(-Math.sin(h) * Math.cos(dec), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(h)) / RAD;
  const azimuth = (az + 360) % 360;
  return { azimuth, altitude, dir: planDir(p, azimuth), stretch: altitude > 0 ? Math.min(MAX_STRETCH, 1 / Math.tan(altitude * RAD)) : MAX_STRETCH };
}

/** Lever et coucher, en heure légale. */
export function daylight(p: Project, season: Season): { rise: number; set: number } {
  const { tilt, noon } = SEASONS[season];
  const lat = latitudeOf(p) * RAD;
  const dec = tilt * RAD;
  const c = (Math.sin(-0.83 * RAD) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
  const half = Math.acos(Math.max(-1, Math.min(1, c))) / RAD / 15;
  return { rise: noon - half, set: noon + half };
}

export function clampHour(p: Project, season: Season, hour: number): number {
  const { rise, set } = daylight(p, season);
  return Math.max(rise, Math.min(set, hour));
}

/** Matin, midi et soir, ramenés dans la journée de la saison. */
export function moments(p: Project, season: Season) {
  const { rise, set } = daylight(p, season);
  return { morning: Math.max(9, rise + 0.75), noon: SEASONS[season].noon, evening: Math.min(19, set - 0.75) };
}

export const compass = (azimuth: number): Compass => (['N', 'E', 'S', 'O'] as const)[Math.round((((azimuth % 360) + 360) % 360) / 90) % 4];

export const fmtHour = (h: number) => {
  const m = Math.round(h * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;
};

// Végétaux ---------------------------------------------------------------

const TREES: Record<string, { evergreen: boolean; low: number }> = {
  'ext-arbre': { evergreen: false, low: 0.35 },
  'ext-sapin': { evergreen: true, low: 0.1 },
  'ext-olivier': { evergreen: true, low: 0.35 },
  'ext-buisson': { evergreen: true, low: 0 },
};
export const isPlant = (kind: string) => kind in TREES;
export const isEvergreen = (kind: string) => TREES[kind]?.evergreen ?? true;
export const treesOf = (p: Project, phase: Phase) => p.items.filter((i) => i.level === p.levels[0]?.id && isPlant(i.kind) && visibleIn(i.status, phase));
export const hedgesOf = (p: Project, phase: Phase) => p.walls.filter((w) => w.level === p.levels[0]?.id && w.kind === 'hedge' && visibleIn(w.status, phase));
export const wallHeight = (p: Project, w: Wall) => w.height ?? WALL_DEFAULTS[w.kind].height ?? p.levels.find((l) => l.id === w.level)?.height ?? 2.5;

export interface PlantFacts {
  height: number;
  /** Distance du tronc (ou de la haie) à la façade la plus proche. */
  facade: number | null;
  /** Limite de parcelle la plus proche ; null sans parcelle ou hors de la parcelle. */
  limit: { distance: number; side: Compass; from: Pt; to: Pt } | null;
  outside: boolean;
  /** Recul demandé par l'article 671 du Code civil, sauf règle locale. */
  required: number;
  ok: boolean;
}

function facts(p: Project, phase: Phase, samples: Pt[], height: number, half: number): PlantFacts {
  const ground = p.levels[0]?.id;
  const house = p.walls.filter((w) => w.level === ground && !isOutdoorWall(w.kind) && visibleIn(w.status, phase));
  const facade = house.length ? Math.max(0, Math.min(...house.flatMap((w) => samples.map((s) => projectOnWall(w, s).distance - w.thickness / 2))) - half) : null;
  const required = height > 2 ? 2 : 0.5;
  const plot = p.plot && p.plot.points.length >= 3 ? p.plot.points : null;
  let limit: PlantFacts['limit'] = null;
  const c = samples[Math.floor(samples.length / 2)];
  if (plot) {
    for (let i = 0; i < plot.length; i++) {
      const edge = { a: plot[i], b: plot[(i + 1) % plot.length] };
      for (const s of samples) {
        const hit = projectOnWall(edge, s);
        if (limit && hit.distance >= limit.distance) continue;
        const l = wallLength(edge) || 1;
        let out = { x: (edge.b.y - edge.a.y) / l, y: -(edge.b.x - edge.a.x) / l };
        const mid = { x: (edge.a.x + edge.b.x) / 2, y: (edge.a.y + edge.b.y) / 2 };
        if (pointInPolygon(add(mid, mul(out, 0.05)), plot)) out = mul(out, -1);
        limit = { distance: hit.distance, side: compass(Math.atan2(out.x, -out.y) / RAD - p.north), from: s, to: hit.point };
      }
    }
  }
  // Un végétal posé pile sur la limite est à 0 m, pas dehors.
  const outside = !!plot && !!limit && limit.distance > 0.05 && !pointInPolygon(c, plot);
  return { height, facade, limit: outside ? null : limit, outside, required, ok: !outside && !!limit && limit.distance >= required - 1e-6 };
}

export const treeFacts = (p: Project, phase: Phase, i: Item) => facts(p, phase, [{ x: i.x, y: i.y }], i.h, 0);
export function hedgeFacts(p: Project, phase: Phase, w: Wall) {
  const at = (t: number) => ({ x: w.a.x + (w.b.x - w.a.x) * t, y: w.a.y + (w.b.y - w.a.y) * t });
  return facts(p, phase, [w.a, at(0.25), at(0.5), at(0.75), w.b], wallHeight(p, w), w.thickness / 2);
}

// Ombres -----------------------------------------------------------------

export function hull(points: Pt[]): Pt[] {
  const s = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: Pt[]) => {
    const out: Pt[] = [];
    for (const q of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) > 0) break;
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half(s.reverse())];
}

const shifted = (points: Pt[], by: Pt) => points.map((q) => add(q, by));
/** Ombre au sol d'un volume droit : son pied, son sommet déplacé et chaque face balayée. */
const extruded = (points: Pt[], by: Pt): Pt[][] => [
  points,
  shifted(points, by),
  ...points.map((a, i) => {
    const b = points[(i + 1) % points.length];
    return [a, b, add(b, by), add(a, by)];
  }),
];
const circle = (c: Pt, r: number): Pt[] => Array.from({ length: 20 }, (_, i) => ({ x: c.x + r * Math.cos((i * Math.PI) / 10), y: c.y + r * Math.sin((i * Math.PI) / 10) }));

export function treeShadow(i: Item, sun: Sun): Pt[] {
  const r = Math.min(i.w, i.d) / 2;
  const at = (h: number) => add({ x: i.x, y: i.y }, mul(sun.dir, -h * sun.stretch));
  const low = TREES[i.kind]?.low ?? 0;
  return hull([...circle(at(i.h * low), r), ...circle(at(i.h * 0.95), r * 0.55)]);
}

export interface Shade {
  dense: Pt[][];
  /** Arbres sans feuilles en hiver : ombre plus claire. */
  light: Pt[][];
}

export function shadows(p: Project, phase: Phase, sun: Sun, season: Season): Shade {
  const out: Shade = { dense: [], light: [] };
  if (sun.altitude <= 0) return out;
  const ground = p.levels[0]?.id;
  const by = (h: number) => mul(sun.dir, -h * sun.stretch);
  for (const l of p.levels) {
    const top = l.elevation + l.height;
    if (top <= 0) continue;
    for (const r of p.rooms) if (r.level === l.id && visibleIn(r.status, phase)) out.dense.push(...extruded(r.points, by(top)));
    for (const w of p.walls) if (w.level === l.id && visibleIn(w.status, phase)) out.dense.push(hull([...wallPolygon(w, 0, wallLength(w)), ...shifted(wallPolygon(w, 0, wallLength(w)), by(l.elevation + wallHeight(p, w)))]));
    for (const r of p.roofs) {
      if (r.level !== l.id) continue;
      const base = l.elevation + (r.base ?? l.height);
      const o = r.overhang;
      const rect = [{ x: r.x - o, y: r.y - o }, { x: r.x + r.w + o, y: r.y - o }, { x: r.x + r.w + o, y: r.y + r.d + o }, { x: r.x - o, y: r.y + r.d + o }];
      const ridge = r.kind === 'flat' ? [] : r.ridge === 'x' ? [{ x: r.x - o, y: r.y + r.d / 2 }, { x: r.x + r.w + o, y: r.y + r.d / 2 }] : [{ x: r.x + r.w / 2, y: r.y - o }, { x: r.x + r.w / 2, y: r.y + r.d + o }];
      out.dense.push(hull([...shifted(rect, by(base)), ...shifted(ridge, by(base + r.rise))]));
    }
  }
  const rooms = p.rooms.filter((r) => r.level === ground && visibleIn(r.status, phase));
  for (const i of p.items) {
    if (i.level !== ground || !visibleIn(i.status, phase) || isElectrical(i.kind) || rooms.some((r) => pointInPolygon(i, r.points))) continue;
    if (isPlant(i.kind)) out[season === 'winter' && !isEvergreen(i.kind) ? 'light' : 'dense'].push(treeShadow(i, sun));
    else if (catalogEntry(i.kind).canopy) out.dense.push(shifted(boxCorners(i), by(i.h)));
    else out.dense.push(...extruded(boxCorners(i), by(itemElevation(i) + i.h)));
  }
  return out;
}

/** Ce que le soleil éclaire : une façade, ou l'arbre qui couvre une terrasse. */
export function lighting(p: Project, phase: Phase, season: Season, hour: number): { facade: Compass } | { tree: Item; zone: string } {
  const sun = sunAt(p, season, hour);
  const zones = p.zones.filter((z) => visibleIn(z.status, phase) && z.surface !== 'water' && z.surface !== 'grass' && z.surface !== 'asphalt');
  for (const tree of treesOf(p, phase)) {
    if (tree.h < 2 || (season === 'winter' && !isEvergreen(tree.kind))) continue;
    const shade = treeShadow(tree, sun);
    const zone = zones.find((z) => pointInPolygon(centroid(z.points), shade));
    if (zone) return { tree, zone: zone.name };
  }
  return { facade: compass(sun.azimuth) };
}

/** Cercle du cadran autour de la parcelle, ou de la maison sans parcelle. */
export function dialCircle(p: Project): { c: Pt; r: number } {
  const pts = p.plot && p.plot.points.length >= 3 ? p.plot.points : builtPoints(p, p.levels[0]?.id ?? 'l0');
  const b = bounds(pts.length ? pts : [{ x: 0, y: 0 }, { x: 8, y: 6 }]);
  const far = Math.max(b.w, b.h) / 2;
  return { c: { x: b.minX + b.w / 2, y: b.minY + b.h / 2 }, r: Math.max(far * 1.12, Math.min(far + 2.5, dist({ x: 0, y: 0 }, { x: b.w / 2, y: b.h / 2 }) + 0.8)) };
}
