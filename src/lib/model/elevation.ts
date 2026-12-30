import { catalogEntry, isElectrical, isOutdoorWall, itemElevation } from './catalog';
import { add, bounds, boxCorners, dist, mul, pointInPolygon, round, signedArea, wallDir, wallLength, wallNormal, wallOpenings } from './geometry';
import { heightLine, roofBase, roofOver, roofPlanes, roofRect, roomSlopes, type Plane } from './roof';
import type { Item, Level, Opening, Phase, Project, Pt, Room, Wall } from './types';
import { visibleIn } from './types';

/** Vue droite : tout se mesure le long de `right` depuis `origin`, et en hauteur. */
export interface View {
  id: string;
  kind: 'wall' | 'facade' | 'section';
  title: string;
  /** Lettre reportée sur le plan. */
  mark: string;
  level: string;
  room?: string;
  origin: Pt;
  right: Pt;
  look: Pt;
  width: number;
  y0: number;
  y1: number;
  /** Distance entre l'œil et le plan dessiné, puis profondeur gardée derrière. */
  front: number;
  back: number;
  /** Contour du mur ou de la façade, en (abscisse, hauteur). */
  outline: Pt[];
  /** Parties coupées, remplies en foncé. */
  cut: Pt[][];
  /** Cotes : chaînes horizontales (abscisses) et verticales (hauteurs). */
  below: number[][];
  heights: number[][];
  /** Projet réduit à ce que la vue montre. */
  project: Project;
}

const uniq = (values: number[], gap = 0.02) => {
  const out: number[] = [];
  for (const v of [...values].sort((a, b) => a - b)) if (!out.length || v - out[out.length - 1] > gap) out.push(round(v));
  return out;
};
/** Chaîne de cotes, sans segment illisible. */
const chain = (values: number[], from: number, to: number) => {
  const inner = uniq(values.filter((v) => v > from + 0.04 && v < to - 0.04), 0.04);
  return [from, ...inner, to];
};

/** Côtés d'une pièce, morceaux alignés réunis, dans le sens des aiguilles d'une montre. */
export function roomSides(r: Pick<Room, 'points'>, min = 0.6): { a: Pt; b: Pt }[] {
  const pts = signedArea(r.points) > 0 ? r.points : [...r.points].reverse();
  const turn = (i: number) => {
    const [p, q, s] = [pts[(i + pts.length - 1) % pts.length], pts[i], pts[(i + 1) % pts.length]];
    const [u, v] = [wallDir({ a: p, b: q }), wallDir({ a: q, b: s })];
    return Math.abs(u.x * v.y - u.y * v.x) > 0.02 && dist(p, q) > 1e-6;
  };
  const corners = pts.filter((_, i) => turn(i));
  return corners.map((a, i) => ({ a, b: corners[(i + 1) % corners.length] })).filter((e) => dist(e.a, e.b) >= min);
}

/** Meubles qui touchent le mur dessiné ou s'y alignent. */
function alongSide(p: Project, room: Room, origin: Pt, right: Pt, look: Pt, width: number, phase: Phase) {
  const out: { it: Item; x0: number; x1: number; depth: number }[] = [];
  for (const it of p.items) {
    if (it.level !== room.level || !visibleIn(it.status, phase)) continue;
    if (it.kind === 'roof-window') continue;
    const at = boxCorners(it).map((q) => ({ x: (q.x - origin.x) * right.x + (q.y - origin.y) * right.y, z: -((q.x - origin.x) * look.x + (q.y - origin.y) * look.y) }));
    const [x0, x1] = [Math.min(...at.map((q) => q.x)), Math.max(...at.map((q) => q.x))];
    const [z0, z1] = [Math.min(...at.map((q) => q.z)), Math.max(...at.map((q) => q.z))];
    if (x1 < 0.02 || x0 > width - 0.02 || z1 < -0.05) continue;
    const inside = pointInPolygon({ x: it.x, y: it.y }, room.points) || pointInPolygon(add({ x: it.x, y: it.y }, mul(look, -0.2)), room.points);
    if (!inside || z0 > 0.35 || z1 > 1.6) continue;
    out.push({ it, x0, x1, depth: z1 });
  }
  return out;
}

const only = (p: Project, level: string | null, items: Item[]): Project => ({
  ...p,
  plot: undefined,
  zones: [],
  walls: p.walls.filter((w) => !isOutdoorWall(w.kind) && (!level || w.level === level)),
  items,
});

/** Murs qui bordent un côté de pièce. */
function sideWalls(p: Project, level: string, a: Pt, b: Pt, phase: Phase): Wall[] {
  const d = wallDir({ a, b });
  return p.walls.filter((w) => {
    if (w.level !== level || !visibleIn(w.status, phase) || isOutdoorWall(w.kind)) return false;
    const e = wallDir(w);
    if (Math.abs(d.x * e.y - d.y * e.x) > 0.05) return false;
    const n = wallNormal(w);
    const off = Math.abs((a.x - w.a.x) * n.x + (a.y - w.a.y) * n.y);
    if (off > w.thickness / 2 + 0.15) return false;
    const t = [w.a, w.b].map((q) => (q.x - a.x) * d.x + (q.y - a.y) * d.y).sort((u, v) => u - v);
    return t[1] > 0.05 && t[0] < dist(a, b) - 0.05;
  });
}

/** Une élévation par mur d'une pièce, vue de l'intérieur. */
export function roomElevations(p: Project, room: Room, phase: Phase): View[] {
  const level = p.levels.find((l) => l.id === room.level)!;
  const ceiling = Math.min(level.height, room.ceiling ?? level.height);
  const slopes = roomSlopes(p, room, ceiling);
  return roomSides(room).map((e, i) => {
    const right = wallDir(e);
    // Sens horaire à l'écran : l'extérieur est à gauche du parcours.
    const look = { x: right.y, y: -right.x };
    const width = dist(e.a, e.b);
    const x = (q: Pt) => (q.x - e.a.x) * right.x + (q.y - e.a.y) * right.y;
    const near = alongSide(p, room, e.a, right, look, width, phase);
    const ops = sideWalls(p, room.level, e.a, e.b, phase).flatMap((w) => wallOpenings(p, w.id, phase).map((o) => ({ o, c: x(add(w.a, mul(wallDir(w), o.offset))) })));
    const top = heightLine(slopes, e.a, e.b, 0, ceiling).map(([k, h]) => ({ x: k * width, y: h }));
    const high = Math.max(...top.map((q) => q.y));
    const furniture = near.filter((n) => !isElectrical(n.it.kind));
    const low = furniture.filter((n) => itemElevation(n.it) < 0.5 && n.it.h > 0.12);
    const up = furniture.filter((n) => itemElevation(n.it) >= 0.5);
    const edges = (list: typeof near) => list.flatMap((n) => [n.x0, n.x1]);
    const chains = [chain(edges(low), 0, width), chain([...edges(up), ...ops.flatMap(({ o, c }) => [c - o.width / 2, c + o.width / 2])], 0, width)].filter((c) => c.length > 2);
    // Meubles hauts et bas alignés : une seule chaîne suffit.
    if (chains.length === 2 && chains[0].length === chains[1].length && chains[0].every((v, k) => Math.abs(v - chains[1][k]) < 0.021)) chains.pop();
    const marks = [
      ...low.map((n) => itemElevation(n.it) + n.it.h),
      ...up.flatMap((n) => [itemElevation(n.it), itemElevation(n.it) + n.it.h]),
      ...ops.flatMap(({ o }) => [o.sill, o.sill + o.height]),
    ];
    const heights = [chain(uniq(marks, 0.07), 0, high)].filter((c) => c.length > 2);
    return {
      id: `${room.id}-${i}`,
      kind: 'wall' as const,
      title: `${room.name} · ${String.fromCharCode(65 + (i % 26))}`,
      mark: String.fromCharCode(65 + (i % 26)),
      level: room.level,
      room: room.id,
      origin: e.a,
      right,
      look,
      width,
      y0: 0,
      y1: high,
      front: Math.max(0.12, ...near.map((n) => n.depth)) + 0.03,
      back: 0.45,
      outline: [{ x: 0, y: 0 }, ...top, { x: width, y: 0 }],
      cut: [],
      below: [...chains, [0, width]],
      heights: [...heights, [0, high]],
      project: only(p, room.level, near.map((n) => n.it)),
    };
  });
}

/** Hauteur du faîtage le plus haut, ou du dernier plafond. */
const topOf = (p: Project) =>
  Math.max(
    ...p.levels.map((l) => l.elevation + l.height),
    ...p.roofs.map((r) => (p.levels.find((l) => l.id === r.level)?.elevation ?? 0) + roofBase(p, r) + r.rise),
  );

const housePoints = (p: Project, phase: Phase) => p.walls.filter((w) => !isOutdoorWall(w.kind) && visibleIn(w.status, phase)).flatMap((w) => {
  const n = mul(wallNormal(w), w.thickness / 2);
  return [add(w.a, n), add(w.b, n), add(w.a, mul(n, -1)), add(w.b, mul(n, -1))];
});

const levelMarks = (p: Project) => p.levels.flatMap((l) => [l.elevation, l.elevation + l.height]);
const FACES = [
  { mark: '1', look: { x: 0, y: 1 } },
  { mark: '2', look: { x: -1, y: 0 } },
  { mark: '3', look: { x: 0, y: -1 } },
  { mark: '4', look: { x: 1, y: 0 } },
];
const WINDS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];

/** Orientation d'une façade d'après le nord du projet. */
export function facing(p: Project, look: Pt): string {
  // Angle depuis le haut du plan, sens horaire, de la direction que regarde la façade.
  const deg = (Math.atan2(-look.x, look.y) * 180) / Math.PI - p.north;
  return WINDS[((Math.round(deg / 45) % 8) + 8) % 8];
}

function frameOf(p: Project, look: Pt, phase: Phase, roofs: boolean) {
  const right = { x: -look.y, y: look.x };
  const pts = [...housePoints(p, phase), ...(roofs ? p.roofs.flatMap((r) => roofRect(r)) : [])];
  const b = bounds(pts);
  const c = { x: b.minX + b.w / 2, y: b.minY + b.h / 2 };
  const along = pts.map((q) => (q.x - c.x) * right.x + (q.y - c.y) * right.y);
  const [lo, hi] = [Math.min(...along), Math.max(...along)];
  return { right, c, lo, width: hi - lo, deep: Math.hypot(b.w, b.h) };
}

/** Les quatre façades, sans le jardin. */
export function facades(p: Project, phase: Phase): View[] {
  if (!housePoints(p, phase).length) return [];
  const y1 = topOf(p);
  const ground = p.levels[0].elevation;
  return FACES.map(({ mark, look }) => {
    const { right, c, lo, width, deep } = frameOf(p, look, phase, true);
    const origin = add(c, mul(right, lo));
    const x = (q: Pt) => (q.x - origin.x) * right.x + (q.y - origin.y) * right.y;
    const walls = p.walls.filter((w) => w.kind === 'exterior' && visibleIn(w.status, phase) && Math.abs(wallDir(w).x * right.x + wallDir(w).y * right.y) > 0.98);
    // Le mur de façade est le plus avancé vers l'œil.
    const depth = (w: Wall) => (w.a.x - c.x) * look.x + (w.a.y - c.y) * look.y;
    const first = Math.min(...walls.map(depth));
    const seen = walls.filter((w) => depth(w) < first + 1.5);
    const ops = seen.flatMap((w) => wallOpenings(p, w.id, phase).map((o) => ({ o, c: x(add(w.a, mul(wallDir(w), o.offset))), base: p.levels.find((l) => l.id === w.level)!.elevation })));
    const ends = seen.flatMap((w) => [x(w.a), x(w.b)]);
    const [w0, w1] = ends.length ? [Math.min(...ends), Math.max(...ends)] : [0, width];
    const list = [...levelMarks(p), ...p.roofs.map((r) => (p.levels.find((l) => l.id === r.level)?.elevation ?? 0) + roofBase(p, r))];
    return {
      id: `facade-${mark}`,
      kind: 'facade' as const,
      title: `Façade ${facing(p, look)}`,
      mark,
      level: p.levels[0].id,
      origin,
      right,
      look,
      width,
      y0: ground,
      y1,
      front: deep + 5,
      back: deep + 5,
      outline: [],
      cut: [],
      below: [chain(ops.flatMap(({ o, c: q }) => [q - o.width / 2, q + o.width / 2]), w0, w1), [w0, w1]].filter((k, i) => i || k.length > 2),
      heights: [chain(uniq([...ops.flatMap(({ o, base }) => [base + o.sill, base + o.sill + o.height])], 0.07), ground, y1), chain(uniq(list, 0.12), ground, y1), [ground, y1]].filter((k, i, all) => i === all.length - 1 || k.length > 2),
      project: only(p, null, []),
    };
  });
}

/** Rectangles pleins d'un mur coupé au point `t` de sa longueur. */
function cutWall(p: Project, w: Wall, l: Level, t: number, phase: Phase, roofTop: number): [number, number][] {
  const top = Math.min(w.height ?? l.height, roofTop);
  let parts: [number, number][] = [[0, top]];
  for (const o of wallOpenings(p, w.id, phase) as Opening[]) {
    if (Math.abs(o.offset - t) > o.width / 2) continue;
    parts = parts.flatMap(([a, b]) => [[a, Math.min(b, o.sill)], [Math.max(a, o.sill + o.height), b]] as [number, number][]).filter(([a, b]) => b - a > 0.005);
  }
  return parts;
}

/** Coupe sur toute la maison. `at` : position du trait, de 0 à 1, à travers la maison. */
export function section(p: Project, axis: 'x' | 'y', at: number | null, phase: Phase): View | null {
  const pts = housePoints(p, phase);
  if (!pts.length) return null;
  const look = axis === 'x' ? { x: 0, y: -1 } : { x: -1, y: 0 };
  const { right, lo, width, deep, c } = frameOf(p, look, phase, true);
  const b = bounds(pts);
  const stair = p.stairs.find((s) => s.view !== '2d' && visibleIn(s.status, phase));
  const parallel = p.walls.filter((w) => visibleIn(w.status, phase) && !isOutdoorWall(w.kind) && Math.abs(wallDir(w).x * right.x + wallDir(w).y * right.y) > 0.98);
  const line = (k: number): Pt => (axis === 'x' ? { x: c.x, y: b.minY + b.h * k } : { x: b.minX + b.w * k, y: c.y });
  const free = (k: number) => parallel.every((w) => Math.abs((w.a.x - line(k).x) * look.x + (w.a.y - line(k).y) * look.y) > w.thickness / 2 + 0.08);
  // Passer par l'escalier dit le plus de choses ; sinon au milieu, jamais dans l'épaisseur d'un mur.
  const through = stair && (axis === 'x' ? (stair.y - b.minY) / b.h : (stair.x - b.minX) / b.w);
  const tries = [at ?? through ?? 0.5, 0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7];
  const k = at ?? tries.find(free) ?? 0.5;
  const q0 = line(k);
  const origin = add(q0, mul(right, lo));
  const end = add(origin, mul(right, width));
  const x = (q: Pt) => (q.x - origin.x) * right.x + (q.y - origin.y) * right.y;
  const cut: Pt[][] = [];
  const rect = (x0: number, x1: number, y0: number, y1: number) => cut.push([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]);
  const facesX: number[] = [];
  for (const l of p.levels) {
    for (const w of p.walls) {
      if (w.level !== l.id || !visibleIn(w.status, phase) || isOutdoorWall(w.kind)) continue;
      const d = wallDir(w);
      const cross = d.x * right.y - d.y * right.x;
      if (Math.abs(cross) < 0.05) continue;
      const t = ((origin.x - w.a.x) * right.y - (origin.y - w.a.y) * right.x) / cross;
      if (t < -w.thickness / 2 || t > wallLength(w) + w.thickness / 2) continue;
      const mid = x(add(w.a, mul(d, t)));
      const half = w.thickness / 2 / Math.abs(cross);
      const roof = roofOver(p, l.id, [w.a, w.b]);
      const spot = add(origin, mul(right, mid));
      const under = roof ? Math.min(...roofPlanes(p, roof).map((f: Plane) => f.a * spot.x + f.b * spot.y + f.c)) : Infinity;
      for (const [y0, y1] of cutWall(p, w, l, t, phase, under)) rect(mid - half, mid + half, l.elevation + (y0 ? y0 : -l.slab), l.elevation + y1);
      facesX.push(mid - half, mid + half);
    }
    // Planchers : là où le trait traverse une pièce, sauf dans une trémie.
    for (const r of p.rooms) {
      if (r.level !== l.id || !visibleIn(r.status, phase)) continue;
      const cuts: number[] = [];
      r.points.forEach((a, i) => {
        const e = r.points[(i + 1) % r.points.length];
        const da = (a.x - origin.x) * look.x + (a.y - origin.y) * look.y;
        const db = (e.x - origin.x) * look.x + (e.y - origin.y) * look.y;
        if (da >= 0 === db >= 0) return;
        cuts.push(x(add(a, mul({ x: e.x - a.x, y: e.y - a.y }, da / (da - db)))));
      });
      cuts.sort((u, v) => u - v);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        let spans: [number, number][] = [[cuts[i], cuts[i + 1]]];
        const below = p.levels[p.levels.indexOf(l) - 1];
        for (const s of below ? p.stairs.filter((e) => e.level === below.id && e.view !== '2d' && e.well !== false && visibleIn(e.status, phase)) : []) {
          const box = boxCorners(s);
          const side = box.map((q) => (q.x - origin.x) * look.x + (q.y - origin.y) * look.y);
          if (Math.min(...side) > 0 || Math.max(...side) < 0) continue;
          const [s0, s1] = [Math.min(...box.map(x)), Math.max(...box.map(x))];
          spans = spans.flatMap(([u, v]) => [[u, Math.min(v, s0)], [Math.max(u, s1), v]] as [number, number][]).filter(([u, v]) => v - u > 0.01);
        }
        for (const [u, v] of spans) rect(u, v, l.elevation - l.slab, l.elevation);
      }
    }
  }
  for (const r of p.roofs) {
    const base = p.levels.find((l) => l.id === r.level)?.elevation ?? 0;
    const box = roofRect(r);
    const side = box.map((q) => (q.x - origin.x) * look.x + (q.y - origin.y) * look.y);
    if (Math.min(...side) > 0 || Math.max(...side) < 0) continue;
    const [r0, r1] = [Math.min(...box.map(x)), Math.max(...box.map(x))];
    const [a, e] = [add(origin, mul(right, r0)), add(origin, mul(right, r1))];
    const top = heightLine(roofPlanes(p, r), a, e, -9, 99).map(([u, h]) => ({ x: r0 + u * (r1 - r0), y: base + h }));
    const t = r.kind === 'flat' ? r.rise : 0.18;
    cut.push([...top.map((q) => ({ x: q.x, y: q.y + (r.kind === 'flat' ? t : 0) })), ...[...top].reverse().map((q) => ({ x: q.x, y: q.y - (r.kind === 'flat' ? 0 : t) }))]);
  }
  const y1 = topOf(p);
  const ground = p.levels[0].elevation;
  const mark = axis === 'x' ? 'A' : 'B';
  const [f0, f1] = facesX.length ? [Math.min(...facesX), Math.max(...facesX)] : [0, dist(origin, end)];
  return {
    id: `section-${axis}`,
    kind: 'section',
    title: `Coupe ${mark}–${mark}`,
    mark,
    level: p.levels[0].id,
    origin,
    right,
    look,
    width,
    y0: ground - p.levels[0].slab,
    y1,
    front: 0.001,
    back: deep + 2,
    outline: [],
    cut,
    below: [chain(facesX, f0, f1), [f0, f1]].filter((q, i) => i || q.length > 2),
    heights: [chain(uniq(levelMarks(p), 0.12), ground, y1), [ground, y1]].filter((q, i) => i || q.length > 2),
    project: { ...only(p, null, p.items.filter((it) => catalogEntry(it.kind).group !== 'Jardin')) },
  };
}

/** Place d'un point du plan dans une vue : utile pour les repères. */
export const alongView = (v: View, q: Pt) => (q.x - v.origin.x) * v.right.x + (q.y - v.origin.y) * v.right.y;
