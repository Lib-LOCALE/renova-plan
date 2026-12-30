import { catalogEntry, isOutdoorWall, OPENING_DEFAULTS, ROOM_CHIPS, WALL_DEFAULTS } from './catalog';
import {
  add,
  bounds,
  boxCorners,
  dist,
  mul,
  pointInPolygon,
  projectOnWall,
  rectPoints,
  round,
  sub,
  wallDir,
  wallLength,
  wallNormal,
} from './geometry';
import type { FloorMaterial, Item, Opening, OpeningKind, OutdoorSurface, OutdoorZone, Phase, Plot, Project, Pt, Ref, Room, Stair, Status, Wall, WallKind } from './types';
import { uid } from './types';
import { findFreeOpeningOffset } from './physics';
import { alignRoofWindow } from './roof';

const JOINT = 0.025;
const roundPt = (p: Pt): Pt => ({ x: round(p.x), y: round(p.y) });

export function addWall(
  p: Project,
  level: string,
  a: Pt,
  b: Pt,
  kind: WallKind = 'partition',
  status: Status = 'existing',
  extra: Partial<Wall> = {},
): Wall {
  const def = WALL_DEFAULTS[kind];
  const wall: Wall = {
    id: uid('w'),
    level,
    a: roundPt(a),
    b: roundPt(b),
    thickness: def.thickness,
    ...(def.height !== undefined ? { height: def.height } : {}),
    kind,
    status,
    ...extra,
  };
  p.walls.push(wall);
  return wall;
}

/** Un mur existant couvre-t-il déjà le segment demandé ? */
function isCovered(p: Project, level: string, a: Pt, b: Pt): boolean {
  return p.walls.some((w) => {
    if (w.level !== level) return false;
    const tol = w.thickness / 2 + 0.16;
    return projectOnWall(w, a).distance < tol && projectOnWall(w, b).distance < tol;
  });
}

export function addRoom(
  p: Project,
  level: string,
  name: string,
  points: Pt[],
  material: FloorMaterial = 'oak',
  status: Status = 'existing',
  color?: string,
): Room {
  const room: Room = {
    id: uid('r'),
    level,
    name,
    points: points.map(roundPt),
    material,
    status,
    color: color ?? ROOM_CHIPS[p.rooms.length % ROOM_CHIPS.length].color,
  };
  p.rooms.push(room);
  return room;
}

/** Pièce rectangulaire avec ses quatre murs ; les murs déjà présents sont réutilisés. */
export function addBoxedRoom(
  p: Project,
  level: string,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  material: FloorMaterial = 'oak',
  status: Status = 'existing',
  kind: WallKind = 'partition',
): Room {
  const t = WALL_DEFAULTS[kind].thickness / 2;
  const [c1, c2, c3, c4] = rectPoints(x - t, y - t, w + 2 * t, h + 2 * t);
  for (const [a, b] of [[c1, c2], [c2, c3], [c3, c4], [c4, c1]] as [Pt, Pt][]) {
    if (!isCovered(p, level, a, b)) addWall(p, level, a, b, kind, status);
  }
  return addRoom(p, level, name, rectPoints(x, y, w, h), material, status);
}

export function addOpening(p: Project, wall: Wall, offset: number, kind: OpeningKind, status: Status = 'existing', extra: Partial<Opening> = {}): Opening {
  const d = OPENING_DEFAULTS[kind];
  const width = extra.width ?? d.width;
  const opening: Opening = {
    id: uid('o'),
    wall: wall.id,
    offset: clampOffset(wall, offset, width),
    width,
    height: d.height,
    sill: d.sill,
    kind,
    status,
    ...extra,
  };
  opening.offset = clampOffset(wall, opening.offset, opening.width);
  p.openings.push(opening);
  return opening;
}

export function clampOffset(wall: Wall, offset: number, width: number): number {
  const len = wallLength(wall);
  const m = width / 2 + 0.03;
  return len <= 2 * m ? len / 2 : Math.max(m, Math.min(len - m, offset));
}

export function addItem(p: Project, level: string, kind: string, x: number, y: number, status: Status = 'existing', extra: Partial<Item> = {}): Item {
  const e = catalogEntry(kind);
  const item: Item = {
    id: uid('i'),
    level,
    kind: e.kind,
    x,
    y,
    w: e.w,
    d: e.d,
    h: e.h,
    ...(e.elevation ? { elevation: e.elevation } : {}),
    rotation: 0,
    status,
    color: e.color,
    cost: e.cost,
    ...extra,
  };
  p.items.push(item);
  return item;
}

export function addStair(p: Project, level: string, x: number, y: number, extra: Partial<Stair> = {}): Stair {
  const s: Stair = { id: uid('s'), level, x, y, w: 2.1, d: 1, rotation: 0, shape: 'quarter', steps: 14, status: 'existing', ...extra };
  p.stairs.push(s);
  return s;
}

interface WallMove {
  wall: Wall;
  da: Pt;
  db: Pt;
}

/** Fait suivre les sommets de pièce collés aux murs déplacés, composante perpendiculaire seule. */
function followRooms(p: Project, level: string, moves: WallMove[], before: Map<string, Pick<Wall, 'a' | 'b'>>) {
  for (const room of p.rooms) {
    if (room.level !== level) continue;
    room.points = room.points.map((v) => {
      let shift = { x: 0, y: 0 };
      for (const m of moves) {
        const old = before.get(m.wall.id)!;
        const q = projectOnWall(old, v);
        if (q.distance > m.wall.thickness / 2 + 0.04) continue;
        const f = q.t / (wallLength(old) || 1);
        const delta = add(mul(m.da, 1 - f), mul(m.db, f));
        const n = wallNormal(old);
        shift = add(shift, mul(n, delta.x * n.x + delta.y * n.y));
      }
      return roundPt(add(v, shift));
    });
  }
}

function applyWallMoves(p: Project, level: string, requests: Map<string, { da?: Pt; db?: Pt }>) {
  const zero = { x: 0, y: 0 };
  const before = new Map(p.walls.filter((w) => w.level === level).map((w) => [w.id, { a: { ...w.a }, b: { ...w.b } }]));
  const endpoint = new Map<string, Pt>();
  const walls = p.walls.filter((w) => w.level === level);
  const queue: [Pt, Pt][] = [];
  for (const [id, r] of requests) {
    const w = walls.find((x) => x.id === id);
    if (!w) continue;
    if (r.da) queue.push([w.a, r.da]);
    if (r.db) queue.push([w.b, r.db]);
  }
  const keyOf = (w: Wall, end: 'a' | 'b') => `${w.id}:${end}`;
  for (const [pt, delta] of queue) {
    for (const w of walls) {
      for (const end of ['a', 'b'] as const) {
        if (dist(w[end], pt) < JOINT && !endpoint.has(keyOf(w, end))) endpoint.set(keyOf(w, end), delta);
      }
    }
  }
  const moves: WallMove[] = [];
  for (const w of walls) {
    const da = endpoint.get(keyOf(w, 'a')) ?? zero;
    const db = endpoint.get(keyOf(w, 'b')) ?? zero;
    if (da === zero && db === zero) continue;
    w.a = roundPt(add(w.a, da));
    w.b = roundPt(add(w.b, db));
    moves.push({ wall: w, da, db });
    for (const o of p.openings) if (o.wall === w.id) o.offset = clampOffset(w, o.offset, o.width);
  }
  followRooms(p, level, moves, before);
}

/** Toitures posées avec une annexe : elles épousent exactement le contour de la pièce. */
function roofsOf(p: Project, r: Room) {
  const b = bounds(r.points);
  const same = (m: number, n: number) => Math.abs(m - n) < 0.02;
  return p.roofs.filter((t) => t.level === r.level && same(t.x, b.minX) && same(t.y, b.minY) && same(t.w, b.w) && same(t.d, b.h));
}

/** Applique un déplacement puis recale les toitures d'annexes sur leur pièce. */
function keepRoofs(p: Project, move: () => void) {
  const pairs = p.rooms.flatMap((r) => roofsOf(p, r).map((t) => [t.id, r.id]));
  move();
  for (const [roofId, roomId] of pairs) {
    const t = p.roofs.find((x) => x.id === roofId);
    const r = p.rooms.find((x) => x.id === roomId);
    if (!t || !r) continue;
    const b = bounds(r.points);
    Object.assign(t, { x: b.minX, y: b.minY, w: b.w, d: b.h });
  }
}

export function moveWall(p: Project, id: string, delta: Pt) {
  const w = p.walls.find((x) => x.id === id);
  if (w) keepRoofs(p, () => applyWallMoves(p, w.level, new Map([[id, { da: delta, db: delta }]])));
}

export function moveWallEnd(p: Project, id: string, end: 'a' | 'b', to: Pt) {
  const w = p.walls.find((x) => x.id === id);
  if (!w) return;
  const delta = sub(to, w[end]);
  keepRoofs(p, () => applyWallMoves(p, w.level, new Map([[id, end === 'a' ? { da: delta } : { db: delta }]])));
}

export function moveRoomVertex(p: Project, id: string, index: number, to: Pt) {
  const r = p.rooms.find((x) => x.id === id);
  if (r) keepRoofs(p, () => void (r.points[index] = roundPt(to)));
}

/** Déplace un côté de pièce et le mur qui le borde. */
export function moveRoomEdge(p: Project, id: string, index: number, delta: Pt) {
  const r = p.rooms.find((x) => x.id === id);
  if (!r) return;
  const j = (index + 1) % r.points.length;
  const a = r.points[index];
  const b = r.points[j];
  const e = wallDir({ a, b });
  const n = { x: -e.y, y: e.x };
  const shift = mul(n, delta.x * n.x + delta.y * n.y);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const wall = p.walls
    .filter((w) => w.level === r.level)
    .map((w) => ({ w, q: projectOnWall(w, mid) }))
    .filter(({ w, q }) => q.distance <= w.thickness / 2 + 0.04)
    .sort((m, n2) => m.q.distance - n2.q.distance)[0]?.w;
  if (wall) moveWall(p, wall.id, shift);
  const fresh = p.rooms.find((x) => x.id === id)!;
  if (!wall) {
    keepRoofs(p, () => {
      fresh.points[index] = roundPt(add(a, shift));
      fresh.points[j] = roundPt(add(b, shift));
    });
  }
}

/** Déplace une pièce avec ses murs, ouvertures et meubles. */
export function moveRoom(p: Project, id: string, delta: Pt) {
  const r = p.rooms.find((x) => x.id === id);
  if (!r) return;
  const edges = r.points.map((a, i) => ({ a, b: r.points[(i + 1) % r.points.length] }));
  const near = (q: Pt, t: number) => edges.some((e) => projectOnWall(e, q).distance <= t / 2 + 0.05);
  for (const w of p.walls) {
    if (w.level !== r.level || !near(w.a, w.thickness + 0.05) || !near(w.b, w.thickness + 0.05)) continue;
    w.a = roundPt(add(w.a, delta));
    w.b = roundPt(add(w.b, delta));
  }
  for (const item of p.items) {
    if (item.level === r.level && pointInPolygon(item, r.points)) {
      item.x = round(item.x + delta.x);
      item.y = round(item.y + delta.y);
    }
  }
  keepRoofs(p, () => void (r.points = r.points.map((v) => roundPt(add(v, delta)))));
}

export function setPlot(p: Project, points: Pt[], surface: OutdoorSurface = 'grass', name?: string): Plot {
  const plot: Plot = {
    points: points.map(roundPt),
    surface,
    ...(name ? { name } : {}),
  };
  p.plot = plot;
  return plot;
}

/** Points du bâti d'un niveau, sans clôtures ni jardin. */
export function builtPoints(p: Project, level: string): Pt[] {
  return [
    ...p.walls.filter((w) => w.level === level && !isOutdoorWall(w.kind)).flatMap((w) => [w.a, w.b]),
    ...p.rooms.filter((r) => r.level === level).flatMap((r) => r.points),
  ];
}

/** Crée ou recadre la parcelle autour du bâti du rez-de-chaussée. */
export function wrapPlotAroundHouse(p: Project, margins = { north: 8, south: 6, east: 4, west: 4 }): Plot {
  const ground = p.levels[0]?.id ?? 'l0';
  const pts = builtPoints(p, ground);
  const surface = p.plot?.surface ?? 'grass';
  const name = p.plot?.name;
  if (!pts.length) return setPlot(p, rectPoints(-6, -9.5, 20, 25), surface, name);
  const b = bounds(pts);
  const snapHalf = (v: number) => Math.round(v * 2) / 2;
  const x0 = snapHalf(b.minX - margins.west);
  const y0 = snapHalf(b.minY - margins.north);
  const x1 = snapHalf(b.maxX + margins.east);
  const y1 = snapHalf(b.maxY + margins.south);
  return setPlot(p, rectPoints(x0, y0, Math.max(4, x1 - x0), Math.max(4, y1 - y0)), surface, name);
}

export function fencePlotPerimeter(p: Project, kind: WallKind = 'fence', status: Status = 'new'): Wall[] {
  if (!p.plot || p.plot.points.length < 3) return [];
  const level = p.levels[0]?.id ?? 'l0';
  const pts = p.plot.points;
  const added: Wall[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (!isCovered(p, level, a, b)) added.push(addWall(p, level, a, b, kind, status));
  }
  return added;
}

export function movePlot(p: Project, delta: Pt) {
  if (!p.plot) return;
  p.plot.points = p.plot.points.map((v) => roundPt(add(v, delta)));
}

export function movePlotVertex(p: Project, index: number, to: Pt) {
  if (!p.plot || !p.plot.points[index]) return;
  p.plot.points[index] = roundPt(to);
}

export function movePlotEdge(p: Project, index: number, delta: Pt) {
  if (!p.plot || p.plot.points.length < 3) return;
  const j = (index + 1) % p.plot.points.length;
  const a = p.plot.points[index];
  const b = p.plot.points[j];
  const e = wallDir({ a, b });
  const n = { x: -e.y, y: e.x };
  const shift = mul(n, delta.x * n.x + delta.y * n.y);
  p.plot.points[index] = roundPt(add(a, shift));
  p.plot.points[j] = roundPt(add(b, shift));
}

export function insertPlotVertex(p: Project) {
  if (!p.plot || p.plot.points.length < 3) return;
  const pts = p.plot.points;
  let best = 0;
  let bestLen = -1;
  for (let i = 0; i < pts.length; i++) {
    const l = dist(pts[i], pts[(i + 1) % pts.length]);
    if (l > bestLen) {
      bestLen = l;
      best = i;
    }
  }
  const a = pts[best];
  const b = pts[(best + 1) % pts.length];
  pts.splice(best + 1, 0, roundPt({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }));
}

export function addZone(
  p: Project,
  name: string,
  points: Pt[],
  surface: OutdoorSurface,
  status: Status = 'new',
  extra: Partial<OutdoorZone> = {},
): OutdoorZone {
  const zone: OutdoorZone = {
    id: uid('z'),
    name,
    points: points.map(roundPt),
    surface,
    status,
    ...(surface === 'water' ? { depth: 1.5 } : { elevation: 0.02 }),
    ...extra,
  };
  p.zones.push(zone);
  return zone;
}

export function moveZone(p: Project, id: string, delta: Pt) {
  const z = p.zones.find((x) => x.id === id);
  if (z) z.points = z.points.map((v) => roundPt(add(v, delta)));
}

export function moveZoneVertex(p: Project, id: string, index: number, to: Pt) {
  const z = p.zones.find((x) => x.id === id);
  if (z && z.points[index]) z.points[index] = roundPt(to);
}

export function moveZoneEdge(p: Project, id: string, index: number, delta: Pt) {
  const z = p.zones.find((x) => x.id === id);
  if (!z || z.points.length < 3) return;
  const j = (index + 1) % z.points.length;
  const a = z.points[index];
  const b = z.points[j];
  const e = wallDir({ a, b });
  const n = { x: -e.y, y: e.x };
  const shift = mul(n, delta.x * n.x + delta.y * n.y);
  z.points[index] = roundPt(add(a, shift));
  z.points[j] = roundPt(add(b, shift));
}

export function moveRef(p: Project, ref: Ref, delta: Pt, phase: Phase = 'after') {
  const box = (e: { x: number; y: number }) => {
    e.x = round(e.x + delta.x);
    e.y = round(e.y + delta.y);
  };
  if (ref.kind === 'wall') moveWall(p, ref.id, delta);
  else if (ref.kind === 'room') moveRoom(p, ref.id, delta);
  else if (ref.kind === 'plot') movePlot(p, delta);
  else if (ref.kind === 'zone') moveZone(p, ref.id, delta);
  else if (ref.kind === 'item') {
    const it = p.items.find((e) => e.id === ref.id)!;
    box(it);
    alignRoofWindow(p, it);
  }
  else if (ref.kind === 'stair') box(p.stairs.find((e) => e.id === ref.id)!);
  else if (ref.kind === 'note') box(p.notes.find((e) => e.id === ref.id)!);
  else if (ref.kind === 'dim') {
    const d = p.dims.find((e) => e.id === ref.id)!;
    d.a = roundPt(add(d.a, delta));
    d.b = roundPt(add(d.b, delta));
  } else if (ref.kind === 'opening') {
    const o = p.openings.find((e) => e.id === ref.id)!;
    const w = p.walls.find((e) => e.id === o.wall)!;
    const dir = wallDir(w);
    const desired = o.offset + delta.x * dir.x + delta.y * dir.y;
    const next = findFreeOpeningOffset(p, w, phase, desired, o.width, o.id);
    if (next !== null) o.offset = next;
  }
}

export function deleteRefs(p: Project, refs: Ref[]) {
  const ids = (kind: Ref['kind']) => new Set(refs.filter((r) => r.kind === kind).map((r) => r.id));
  const walls = ids('wall');
  const openings = ids('opening');
  const rooms = ids('room');
  const zones = ids('zone');
  const items = ids('item');
  const stairs = ids('stair');
  const dims = ids('dim');
  const notes = ids('note');
  if (refs.some((r) => r.kind === 'plot')) p.plot = undefined;
  const roofs = new Set(p.rooms.filter((r) => rooms.has(r.id)).flatMap((r) => roofsOf(p, r).map((t) => t.id)));
  p.roofs = p.roofs.filter((e) => !roofs.has(e.id));
  p.walls = p.walls.filter((e) => !walls.has(e.id));
  p.openings = p.openings.filter((e) => !openings.has(e.id) && !walls.has(e.wall));
  p.rooms = p.rooms.filter((e) => !rooms.has(e.id));
  p.zones = p.zones.filter((e) => !zones.has(e.id));
  p.items = p.items.filter((e) => !items.has(e.id));
  p.stairs = p.stairs.filter((e) => !stairs.has(e.id));
  p.dims = p.dims.filter((e) => !dims.has(e.id));
  p.notes = p.notes.filter((e) => !notes.has(e.id));
}

export function duplicateRefs(p: Project, refs: Ref[], offset: Pt = { x: 0.3, y: 0.3 }): Ref[] {
  const out: Ref[] = [];
  const shift = (q: Pt) => roundPt(add(q, offset));
  for (const r of refs) {
    if (r.kind === 'wall') {
      const e = p.walls.find((x) => x.id === r.id)!;
      const c = { ...structuredClone(e), id: uid('w'), a: shift(e.a), b: shift(e.b) };
      p.walls.push(c);
      out.push({ kind: 'wall', id: c.id });
    } else if (r.kind === 'room') {
      const e = p.rooms.find((x) => x.id === r.id)!;
      const c = { ...structuredClone(e), id: uid('r'), points: e.points.map(shift), name: `${e.name} 2` };
      p.rooms.push(c);
      out.push({ kind: 'room', id: c.id });
    } else if (r.kind === 'zone') {
      const e = p.zones.find((x) => x.id === r.id)!;
      const c = { ...structuredClone(e), id: uid('z'), points: e.points.map(shift), name: `${e.name} 2` };
      p.zones.push(c);
      out.push({ kind: 'zone', id: c.id });
    } else if (r.kind === 'item') {
      const e = p.items.find((x) => x.id === r.id)!;
      const c = { ...e, id: uid('i'), x: e.x + offset.x, y: e.y + offset.y };
      p.items.push(c);
      out.push({ kind: 'item', id: c.id });
    } else if (r.kind === 'stair') {
      const e = p.stairs.find((x) => x.id === r.id)!;
      const c = { ...e, id: uid('s'), x: e.x + offset.x, y: e.y + offset.y };
      p.stairs.push(c);
      out.push({ kind: 'stair', id: c.id });
    } else if (r.kind === 'opening') {
      const e = p.openings.find((x) => x.id === r.id)!;
      const w = p.walls.find((x) => x.id === e.wall)!;
      const c = { ...e, id: uid('o'), tag: undefined, offset: clampOffset(w, e.offset + e.width + 0.2, e.width) };
      p.openings.push(c);
      out.push({ kind: 'opening', id: c.id });
    }
  }
  return out;
}

export function setStatus(p: Project, refs: Ref[], status: Status) {
  for (const r of refs) {
    const list: { id: string; status?: Status }[] | null =
      r.kind === 'wall' ? p.walls : r.kind === 'opening' ? p.openings : r.kind === 'room' ? p.rooms : r.kind === 'zone' ? p.zones : r.kind === 'item' ? p.items : r.kind === 'stair' ? p.stairs : null;
    const e = list?.find((x) => x.id === r.id);
    if (e) e.status = status;
  }
}

export function levelBounds(p: Project, level?: string) {
  const pts: Pt[] = [];
  for (const w of p.walls) if (!level || w.level === level) pts.push(w.a, w.b);
  for (const r of p.rooms) if (!level || r.level === level) pts.push(...r.points);
  for (const i of p.items) if (!level || i.level === level) pts.push(...boxCorners(i));
  if (!level || level === p.levels[0]?.id) {
    if (p.plot) pts.push(...p.plot.points);
    for (const z of p.zones ?? []) pts.push(...z.points);
  }
  return pts;
}

/** Coupe un mur en deux au point voulu ; refuse à ras d'un bout ou au milieu d'une ouverture. */
export function splitWall(p: Project, id: string, at: Pt): Wall | null {
  const w = p.walls.find((x) => x.id === id);
  if (!w) return null;
  const cut = projectOnWall(w, at).t;
  const len = wallLength(w);
  if (cut < 0.1 || cut > len - 0.1) return null;
  const holes = p.openings.filter((o) => o.wall === id);
  if (holes.some((o) => Math.abs(o.offset - cut) < o.width / 2 + 0.03)) return null;
  const mid = roundPt(add(w.a, mul(wallDir(w), cut)));
  const second: Wall = { ...structuredClone(w), id: uid('w'), a: mid, b: w.b };
  w.b = { ...mid };
  p.walls.splice(p.walls.indexOf(w) + 1, 0, second);
  for (const r of p.rooms) if (r.covers?.[id]) r.covers[second.id] = { ...r.covers[id] };
  for (const o of holes) {
    if (o.offset < cut) continue;
    o.wall = second.id;
    o.offset = round(o.offset - cut);
  }
  return second;
}

/** Retire un étage et tout ce qu'il contient ; ceux du dessus redescendent d'autant. */
export function removeLevel(p: Project, id: string) {
  const i = p.levels.findIndex((l) => l.id === id);
  if (i < 0 || p.levels.length < 2) return;
  const [gone] = p.levels.splice(i, 1);
  if (i > 0) for (const l of p.levels.slice(i)) l.elevation = round(l.elevation - gone.height - gone.slab);
  const walls = new Set(p.walls.filter((w) => w.level === id).map((w) => w.id));
  p.openings = p.openings.filter((o) => !walls.has(o.wall));
  const kept = <T extends { level: string }>(list: T[]) => list.filter((e) => e.level !== id);
  p.walls = kept(p.walls);
  p.rooms = kept(p.rooms);
  p.items = kept(p.items);
  p.stairs = kept(p.stairs);
  p.dims = kept(p.dims);
  p.notes = kept(p.notes);
  p.roofs = kept(p.roofs);
  p.underlays = kept(p.underlays);
  p.views = p.views && kept(p.views);
  p.photos = p.photos && kept(p.photos);
}

/** Échange un étage avec son voisin du dessus (1) ou du dessous (-1). */
export function shiftLevel(p: Project, id: string, step: 1 | -1) {
  const i = p.levels.findIndex((l) => l.id === id);
  const low = Math.min(i, i + step);
  if (i < 0 || low < 0 || low + 1 >= p.levels.length) return;
  const base = p.levels[low].elevation;
  [p.levels[low], p.levels[low + 1]] = [p.levels[low + 1], p.levels[low]];
  p.levels[low].elevation = base;
  p.levels[low + 1].elevation = round(base + p.levels[low].height + p.levels[low].slab);
}
