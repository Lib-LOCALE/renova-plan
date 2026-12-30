import { bounds, clipHalf, pointInPolygon, polygonArea, rotatePoint, subtractConvex, wallDir } from './geometry';
import { builtPoints } from './ops';
import type { Item, Level, Phase, Project, Pt, Roof, RoofKind, Room, Stair } from './types';
import { uid, visibleIn } from './types';

/** Hauteur a·x + b·y + c d'un pan, au point (x, y) du plan. */
export interface Plane {
  a: number;
  b: number;
  c: number;
}
export interface Pan {
  points: Pt[];
  plane: Plane;
}

export const ROOF_KINDS: { id: RoofKind; label: string }[] = [
  { id: 'gable', label: '2 pans' },
  { id: 'hip', label: '4 pans' },
  { id: 'shed', label: 'Monopente' },
  { id: 'flat', label: 'Plate' },
];
export const ROOF_WINDOW = 'roof-window';
/** En dessous, une surface ne compte pas en loi Carrez. */
export const CARREZ_HEIGHT = 1.8;

export const planeAt = (f: Plane, q: Pt) => f.a * q.x + f.b * q.y + f.c;
export const lift = (f: Plane, dy: number): Plane => ({ ...f, c: f.c + dy });

/** Rectangle couvert, avec ou sans débord. */
export function roofRect(r: Roof, overhang = r.overhang): Pt[] {
  const [x0, y0, x1, y1] = [r.x - overhang, r.y - overhang, r.x + r.w + overhang, r.y + r.d + overhang];
  return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
}

/** Distance horizontale entre le bas et le haut d'un pan. */
export function roofRun(r: Roof): number {
  const w = r.w + 2 * r.overhang;
  const d = r.d + 2 * r.overhang;
  if (r.kind === 'hip') return Math.min(w, d) / 2;
  const across = r.ridge === 'x' ? d : w;
  return r.kind === 'shed' ? across : across / 2;
}

export const roofPitch = (r: Roof) => (r.kind === 'flat' ? 0 : (Math.atan2(r.rise, roofRun(r)) * 180) / Math.PI);
export const riseFor = (r: Roof, degrees: number) => Math.tan((Math.min(75, Math.max(1, degrees)) * Math.PI) / 180) * roofRun(r);

export const roofBase = (p: Project, r: Roof) => r.base ?? p.levels.find((l) => l.id === r.level)?.height ?? 2.5;

/** Pans d'un toit, en hauteur depuis le sol de son niveau. Le toit est le plus bas de ces plans. */
export function roofPlanes(p: Project, r: Roof): Plane[] {
  const base = roofBase(p, r);
  if (r.kind === 'flat') return [{ a: 0, b: 0, c: base }];
  const [p0, , p1] = roofRect(r);
  const s = r.rise / Math.max(roofRun(r), 0.01);
  const north: Plane = { a: 0, b: s, c: base - s * p0.y };
  const south: Plane = { a: 0, b: -s, c: base + s * p1.y };
  const west: Plane = { a: s, b: 0, c: base - s * p0.x };
  const east: Plane = { a: -s, b: 0, c: base + s * p1.x };
  if (r.kind === 'hip') return [north, south, west, east];
  const [low, high] = r.ridge === 'x' ? [north, south] : [west, east];
  if (r.kind === 'shed') return [r.flip ? low : high];
  return [low, high];
}

/** Parties d'un contour où chaque pan est le plus bas. */
export function splitByPlanes(points: Pt[], planes: Plane[]): Pan[] {
  return planes
    .map((f, i) => ({
      plane: f,
      points: planes.reduce((pts, g, j) => (i === j ? pts : clipHalf(pts, g.a - f.a, g.b - f.b, g.c - f.c)), points),
    }))
    .filter((x) => x.points.length > 2 && polygonArea(x.points) > 1e-4);
}

export const roofPans = (p: Project, r: Roof): Pan[] => splitByPlanes(roofRect(r), roofPlanes(p, r));

/** Surface réelle de couverture, débords compris. */
export const roofArea = (p: Project, r: Roof) => roofPans(p, r).reduce((s, x) => s + polygonArea(x.points) * Math.hypot(1, x.plane.a, x.plane.b), 0);

/** Toit en pente qui couvre tous ces points ; le plus haut quand plusieurs se recouvrent. */
export function roofOver(p: Project, level: string, points: Pt[]): Roof | undefined {
  const inside = (r: Roof, q: Pt) => {
    const o = Math.max(r.overhang, 0.05);
    return q.x >= r.x - o && q.x <= r.x + r.w + o && q.y >= r.y - o && q.y <= r.y + r.d + o;
  };
  return p.roofs
    .filter((r) => r.level === level && r.kind !== 'flat' && points.every((q) => inside(r, q)))
    .sort((a, b) => roofBase(p, b) + b.rise - roofBase(p, a) - a.rise)[0];
}

const middle = (pts: Pt[]) => {
  const b = bounds(pts);
  return { x: b.minX + b.w / 2, y: b.minY + b.h / 2 };
};

/** Plans qui coupent le volume de la pièce ; vide si le plafond reste plat. */
export function roomSlopes(p: Project, r: Pick<Room, 'level' | 'points'>, ceiling: number): Plane[] {
  const roof = roofOver(p, r.level, [middle(r.points)]);
  if (!roof || roofBase(p, roof) >= ceiling) return [];
  const planes = roofPlanes(p, roof);
  return r.points.some((q) => planes.some((f) => planeAt(f, q) < ceiling - 1e-6)) ? planes : [];
}

/** Plafond d'une pièce : partie plate et rampants. */
export function ceilingPans(p: Project, r: Pick<Room, 'level' | 'points'>, ceiling: number): Pan[] {
  return splitByPlanes(r.points, [...roomSlopes(p, r, ceiling), { a: 0, b: 0, c: ceiling }]);
}

/** Hauteur sous les pans le long de [a, b] : couples (part du trajet, hauteur) à chaque cassure. */
export function heightLine(planes: Plane[], a: Pt, b: Pt, y0: number, y1: number): [number, number][] {
  const lines = [...planes.map((f) => [planeAt(f, a), planeAt(f, b)]), [y1, y1]];
  const cuts = new Set([0, 1]);
  const cross = (u: number[], v: number[]) => {
    const k = (v[0] - u[0]) / (u[1] - u[0] - (v[1] - v[0]));
    if (k > 0 && k < 1) cuts.add(k);
  };
  lines.forEach((u, i) => {
    for (const v of lines.slice(i + 1)) cross(u, v);
    cross(u, [y0, y0]);
  });
  const at = [...cuts].sort((u, v) => u - v);
  const h = (k: number) => Math.max(0, Math.min(...lines.map(([u, v]) => u + (v - u) * k)) - y0);
  return at.map((k) => [k, y0 + h(k)]);
}

/** Surface de mur entre deux hauteurs, le long de [a, b], sous les pans donnés. */
export function areaUnder(planes: Plane[], a: Pt, b: Pt, y0: number, y1: number): number {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (y1 <= y0 || len < 1e-6) return 0;
  const line = heightLine(planes, a, b, y0, y1);
  return line.slice(1).reduce((s, [k, h], i) => s + ((line[i][1] + h) / 2 - y0) * (k - line[i][0]) * len, 0);
}

/** Contour d'un escalier sur le plan. */
export function stairRect(s: Stair): Pt[] {
  const c = { x: s.x, y: s.y };
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => rotatePoint({ x: s.x + (a * s.w) / 2, y: s.y + (b * s.d) / 2 }, c, s.rotation));
}

/** Escaliers qui percent le plancher d'un niveau : ceux du niveau du dessous. */
export function wellsOf(p: Project, level: string, phase: Phase): Stair[] {
  const below = p.levels[p.levels.findIndex((l) => l.id === level) - 1];
  return below ? p.stairs.filter((s) => s.level === below.id && s.view !== '2d' && s.well !== false && visibleIn(s.status, phase)) : [];
}

/** Trémies encore visibles : celles qu'un escalier dessiné à ce niveau ne recouvre pas. */
export function openWells(p: Project, level: string, phase: Phase): Stair[] {
  const here = p.stairs.filter((s) => s.level === level && visibleIn(s.status, phase));
  return wellsOf(p, level, phase).filter((w) => !here.some((s) => pointInPolygon(s, stairRect(w))));
}

/** Côtés à protéger autour d'une trémie : tous, sauf l'arrivée et ceux déjà bordés d'un mur. */
export function wellRails(p: Project, level: string, phase: Phase, s: Stair): { a: Pt; b: Pt }[] {
  if (s.guard === false) return [];
  const [x, y] = [s.w / 2, s.d / 2];
  const k = s.flip ? 1 : -1;
  const out: [number, number, number, number][] = [];
  if (s.shape === 'straight') out.push([-x, -y, x, -y], [-x, y, x, y], [-x, -y, -x, y]);
  else if (s.shape === 'quarter') out.push([-x, -y, -x, y], [x, -y, x, y], [-x, -k * y, x, -k * y], [-x, k * y, x - s.d, k * y]);
  else out.push([-x, -y, x, -y], [-x, y, x, y], [x, -y, x, y], [-x, 0, -x, -k * y]);
  const c = { x: s.x, y: s.y };
  const world = (px: number, py: number) => rotatePoint({ x: s.x + px, y: s.y + py }, c, s.rotation);
  const walls = p.walls.filter((w) => w.level === level && visibleIn(w.status, phase));
  return out
    .map(([x0, y0, x1, y1]) => ({ a: world(x0, y0), b: world(x1, y1) }))
    .filter((e) => {
      if (Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) < 0.1) return false;
      const m = { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 };
      const d = wallDir(e);
      return !walls.some((w) => {
        const f = wallDir(w);
        const v = { x: m.x - w.a.x, y: m.y - w.a.y };
        const along = v.x * f.x + v.y * f.y;
        const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
        return Math.abs(d.x * f.y - d.y * f.x) < 0.1 && along > 0 && along < len && Math.abs(-v.x * f.y + v.y * f.x) < w.thickness / 2 + 0.2;
      });
    });
}

/** Surface loi Carrez d'une pièce : 1,80 m de hauteur, escaliers et trémies déduits. */
export function carrezArea(p: Project, r: Room, ceiling: number): number {
  if (ceiling < CARREZ_HEIGHT) return 0;
  let parts = [roomSlopes(p, r, ceiling).reduce((pts, f) => clipHalf(pts, f.a, f.b, f.c - CARREZ_HEIGHT), r.points)];
  const stairs = p.stairs.filter((s) => s.level === r.level && s.view !== '3d' && s.status !== 'demolish');
  for (const s of [...stairs, ...openWells(p, r.level, 'after')]) parts = parts.flatMap((x) => subtractConvex(x, stairRect(s)));
  return parts.reduce((s, x) => s + (x.length > 2 ? polygonArea(x) : 0), 0);
}

/** Ligne à 1,80 m d'une pièce sous rampants : contour de la partie qui compte. */
export function headroom(p: Project, r: Room, ceiling: number): Pt[] | null {
  const planes = roomSlopes(p, r, ceiling);
  if (!planes.some((f) => r.points.some((q) => planeAt(f, q) < CARREZ_HEIGHT))) return null;
  return planes.reduce((pts, f) => clipHalf(pts, f.a, f.b, f.c - CARREZ_HEIGHT), r.points);
}

/** Pan où se pose une fenêtre de toit, et son contour sur le plan. */
export function roofWindow(p: Project, it: Pick<Item, 'level' | 'x' | 'y' | 'w' | 'd'>, margin = 0): { roof: Roof; plane: Plane; points: Pt[] } | null {
  const roof = roofOver(p, it.level, [it]);
  if (!roof) return null;
  const planes = roofPlanes(p, roof);
  const plane = planes.reduce((a, b) => (planeAt(b, it) < planeAt(a, it) ? b : a));
  const slope = Math.hypot(plane.a, plane.b);
  const g = slope > 1e-6 ? { x: plane.a / slope, y: plane.b / slope } : { x: 0, y: 1 };
  const u = it.w / 2 + margin;
  const v = it.d / 2 / Math.hypot(1, slope) + margin;
  return { roof, plane, points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: it.x + -g.y * a * u + g.x * b * v, y: it.y + g.x * a * u + g.y * b * v })) };
}

/** Une fenêtre de toit suit toujours la pente. */
export function alignRoofWindow(p: Project, it: Item) {
  const f = it.kind === ROOF_WINDOW && roofWindow(p, it)?.plane;
  if (f) it.rotation = Math.round((Math.atan2(f.b, f.a) * 180) / Math.PI + 90 + 360) % 360;
}

export function alignRoofWindows(p: Project, r: Roof) {
  for (const it of p.items) if (it.level === r.level) alignRoofWindow(p, it);
}

/** Couvre la maison : change la forme du toit principal, ou en pose un neuf hors des annexes déjà couvertes. */
export function coverWithRoof(p: Project, level: string, kind: RoofKind): Roof | null {
  const here = p.roofs.filter((r) => r.level === level);
  const pts = builtPoints(p, level);
  const free = pts.filter((q) => !here.some((r) => pointInPolygon(q, roofRect(r, 0.05))));
  if (free.length < 3) {
    const main = here.sort((a, b) => b.w * b.d - a.w * a.d)[0];
    if (!main) return null;
    // Un toit plat n'a que son épaisseur : on lui rend une pente courante.
    if (kind === 'flat') main.rise = 0.2;
    else if (main.kind === 'flat') main.rise = riseFor({ ...main, kind }, 30);
    main.kind = kind;
    alignRoofWindows(p, main);
    return main;
  }
  const b = bounds(free);
  const roof: Roof = { id: uid('t'), level, x: b.minX, y: b.minY, w: b.w, d: b.h, kind, ridge: b.w >= b.h ? 'x' : 'y', rise: 0.2, overhang: 0.3, color: '#a8583c' };
  if (kind !== 'flat') roof.rise = Math.round(riseFor(roof, kind === 'shed' ? 12 : 30) * 100) / 100;
  p.roofs.push(roof);
  return roof;
}

/** Hauteur de marche, giron sur la ligne de foulée et formule de Blondel (2 h + g). */
export function stairSteps(l: Pick<Level, 'height' | 'slab'>, s: Stair) {
  const rise = (l.height + l.slab) / s.steps;
  const going = walkLine(s) / s.steps;
  const blondel = 2 * rise + going;
  return { rise, going, blondel, ok: blondel >= 0.595 && blondel <= 0.645 && rise <= 0.21 && going >= 0.21 };
}

const walkLine = (s: Stair) => (s.shape === 'straight' ? s.w : s.shape === 'quarter' ? s.w - s.d + (Math.PI * s.d) / 4 : 2 * (s.w - s.d / 2) + (Math.PI * s.d) / 4);

/** Règle marches et longueur pour un escalier confortable. */
export function comfortStair(l: Pick<Level, 'height' | 'slab'>, s: Stair) {
  s.steps = Math.max(3, Math.round((l.height + l.slab) / 0.175));
  const need = (0.63 - (2 * (l.height + l.slab)) / s.steps) * s.steps;
  const k = s.shape === 'half' ? 2 : 1;
  s.w = Math.ceil((s.w + (need - walkLine(s)) / k) * 100) / 100;
  // Un tournant garde au moins son palier.
  if (s.shape !== 'straight') s.w = Math.max(s.w, s.shape === 'half' ? s.d / 2 + 0.5 : s.d + 0.5);
}

