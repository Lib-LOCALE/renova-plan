import { catalogEntry, OPENING_DEFAULTS } from './catalog';
import { add, bounds, clipToRect, mul, pointInPolygon, polygonArea, projectOnWall, rectPoints, round, wallLength, wallNormal } from './geometry';
import { addBoxedRoom, addItem, addOpening, addStair, addZone, deleteRefs, setPlot } from './ops';
import { checkItemCollision, clampToWallSide, findFreeOpeningOffset, itemGap, resolveWalls, restOnSupport, snapToItems } from './physics';
import { alignRoofWindow } from './roof';
import type { FloorMaterial, Item, Opening, OpeningKind, OutdoorSurface, OutdoorZone, Phase, Plot, Project, Pt, Ref, RoofKind, Room, Stair, StairShape, Status, Wall, WallKind } from './types';
import { uid, visibleIn } from './types';

export interface RoomPreset {
  id: string;
  name: string;
  w: number;
  h: number;
  material: FloorMaterial;
  color: string;
  wallKind?: WallKind;
  wallHeight?: number;
  openings?: { side: 'south' | 'north' | 'east' | 'west'; kind: OpeningKind; offsetRatio?: number }[];
  roof?: { kind: RoofKind; rise: number; overhang: number; color: string };
}

export interface PlotPreset {
  id: string;
  name: string;
  w: number;
  h: number;
  surface: OutdoorSurface;
}

export interface ZonePreset {
  id: string;
  name: string;
  w: number;
  h: number;
  surface: OutdoorSurface;
  depth?: number;
  elevation?: number;
}

export const ROOM_PRESETS: RoomPreset[] = [
  { id: 'living', name: 'Séjour', w: 5, h: 4, material: 'oak', color: '#f3c969' },
  { id: 'bedroom', name: 'Chambre', w: 3.5, h: 3, material: 'oak', color: '#a98ccf' },
  { id: 'kitchen', name: 'Cuisine', w: 3.5, h: 2.8, material: 'tile', color: '#5fbfa8' },
  { id: 'bath', name: 'Salle de bain', w: 2.5, h: 2, material: 'tile', color: '#62b7d3' },
  { id: 'wc', name: 'WC', w: 1.2, h: 1.6, material: 'tile', color: '#7f9fdc' },
  { id: 'office', name: 'Bureau', w: 3, h: 2.6, material: 'oak', color: '#f2a65a' },
  { id: 'hall', name: 'Entrée', w: 2, h: 1.8, material: 'tile', color: '#cdb596' },
  { id: 'garage', name: 'Garage', w: 3, h: 6, material: 'concrete', color: '#b4bcc4' },
];

export const ANNEX_PRESETS: RoomPreset[] = [
  {
    id: 'garage-1',
    name: 'Garage simple',
    w: 3,
    h: 6,
    material: 'concrete',
    color: '#b4bcc4',
    wallKind: 'exterior',
    openings: [{ side: 'south', kind: 'garage-door' }],
    roof: { kind: 'flat', rise: 0.2, overhang: 0.15, color: '#4a5056' },
  },
  {
    id: 'garage-2',
    name: 'Garage double',
    w: 6,
    h: 6,
    material: 'concrete',
    color: '#b4bcc4',
    wallKind: 'exterior',
    openings: [
      { side: 'south', kind: 'garage-door', offsetRatio: 0.28 },
      { side: 'south', kind: 'garage-door', offsetRatio: 0.72 },
    ],
    roof: { kind: 'flat', rise: 0.2, overhang: 0.15, color: '#4a5056' },
  },
  {
    id: 'shed-small',
    name: 'Abri de jardin',
    w: 3,
    h: 2.5,
    material: 'oak',
    color: '#cdb596',
    wallKind: 'exterior',
    wallHeight: 2.2,
    openings: [{ side: 'south', kind: 'door' }],
    roof: { kind: 'gable', rise: 0.7, overhang: 0.2, color: '#7d5a3b' },
  },
  {
    id: 'shed-large',
    name: 'Grand abri bois',
    w: 4,
    h: 3,
    material: 'oak',
    color: '#cdb596',
    wallKind: 'exterior',
    wallHeight: 2.25,
    openings: [{ side: 'south', kind: 'double-door' }],
    roof: { kind: 'gable', rise: 0.85, overhang: 0.25, color: '#7d5a3b' },
  },
];

export const PLOT_PRESETS: PlotPreset[] = [
  { id: 'plot-300', name: 'Parcelle 300 m²', w: 15, h: 20, surface: 'grass' },
  { id: 'plot-500', name: 'Parcelle 500 m²', w: 20, h: 25, surface: 'grass' },
  { id: 'plot-800', name: 'Parcelle 800 m²', w: 25, h: 32, surface: 'grass' },
  { id: 'plot-1000', name: 'Parcelle 1000 m²', w: 25, h: 40, surface: 'grass' },
];

export const ZONE_PRESETS: ZonePreset[] = [
  { id: 'pool-8x4', name: 'Piscine 8×4', w: 8, h: 4, surface: 'water', depth: 1.5 },
  { id: 'pool-mini', name: 'Mini-piscine', w: 4, h: 2.5, surface: 'water', depth: 1.4 },
  { id: 'pool-lap', name: 'Couloir de nage', w: 10, h: 3, surface: 'water', depth: 1.5 },
  { id: 'deck-wood', name: 'Terrasse bois', w: 6, h: 3.5, surface: 'wood-deck', elevation: 0.04 },
  { id: 'deck-stone', name: 'Terrasse pierre', w: 5, h: 3.5, surface: 'stone', elevation: 0.03 },
  { id: 'driveway', name: 'Allée voiture', w: 3.5, h: 8, surface: 'asphalt', elevation: 0.015 },
  { id: 'courtyard', name: 'Cour gravier', w: 6, h: 5, surface: 'gravel', elevation: 0.01 },
  { id: 'path-paving', name: 'Allée pavée', w: 1.8, h: 6, surface: 'paving', elevation: 0.015 },
  { id: 'garden-bed', name: 'Potager / Massif', w: 4, h: 2, surface: 'soil', elevation: 0.02 },
];

// Ces meubles se posent librement ; les autres viennent s'adosser au mur le plus proche.
const FREE = new Set(['coffee-table', 'dining-table', 'rug', 'island', 'plant', 'office-chair', 'bathtub-free', 'wire-coffee-table', 'high-chair', 'dining-wood-set', 'bar-stool']);
const BACK_AT_FRONT = new Set(['sofa', 'armchair', 'chair']);
const grid = (v: number, s = 0.05) => Math.round(v / s) * s;
const walls = (p: Project, level: string, phase: Phase) => p.walls.filter((w) => w.level === level && visibleIn(w.status, phase));

function nearestWall(list: Wall[], q: Pt, reach: (w: Wall) => number) {
  let best: { wall: Wall; t: number; point: Pt; distance: number } | null = null;
  for (const wall of list) {
    const r = projectOnWall(wall, q);
    if (r.distance <= reach(wall) && (!best || r.distance < best.distance)) best = { wall, ...r };
  }
  return best;
}

export function placeItem(p: Project, level: string, phase: Phase, kind: string, q: Pt, status: Status, turn = 0, opts?: { free?: boolean; preset?: Partial<Item> }): Item {
  const e = { ...catalogEntry(kind), ...opts?.preset };
  const isFree = FREE.has(kind) || !!e.free || e.mount === 'ceiling';
  let at = { x: grid(q.x), y: grid(q.y) };
  let rotation = turn;
  if (!opts?.free && !isFree) {
    const near = nearestWall(walls(p, level, phase), q, (w) => w.thickness / 2 + e.d / 2 + 0.45);
    if (near) {
      const n = wallNormal(near.wall);
      const side = (q.x - near.point.x) * n.x + (q.y - near.point.y) * n.y >= 0 ? 1 : -1;
      at = add(near.point, mul(n, side * (near.wall.thickness / 2 + e.d / 2 + 0.015)));
      const toWall = mul(n, -side);
      const deg = BACK_AT_FRONT.has(kind) ? Math.atan2(-toWall.x, toWall.y) : Math.atan2(toWall.x, -toWall.y);
      rotation = Math.round((deg * 180) / Math.PI) + turn;
    }
  }
  const item = addItem(p, level, kind, at.x, at.y, status, { ...opts?.preset, rotation });
  if (!opts?.free && e.mount !== 'ceiling') {
    resolveWalls(p, level, phase, item, q, true);
    snapToItems(p, level, phase, item, [item.id]);
    resolveWalls(p, level, phase, item, q, false);
  }
  restOnSupport(p, phase, item);
  alignRoofWindow(p, item);
  return item;
}

/** Copie un meuble juste à côté de l'original quand la place est libre, comme on aligne des caissons. */
export function duplicateBeside(p: Project, phase: Phase, source: Item, copy: Item) {
  const r = (source.rotation * Math.PI) / 180;
  const step = source.w + itemGap(source.kind, source.kind);
  const fallback = { x: copy.x, y: copy.y };
  for (const side of [1, -1]) {
    copy.x = round(source.x + Math.cos(r) * step * side);
    copy.y = round(source.y + Math.sin(r) * step * side);
    if (!checkItemCollision(p, copy.level, phase, copy, [copy.id])) return;
  }
  Object.assign(copy, fallback);
}

export function placeOpening(p: Project, level: string, phase: Phase, kind: OpeningKind, q: Pt, status: Status): Opening | null {
  const near = nearestWall(walls(p, level, phase), q, () => 1.1);
  if (!near) return null;
  const len = wallLength(near.wall);
  if (len < 0.55) return null;
  const width = Math.min(OPENING_DEFAULTS[kind].width, round(len - 0.04));
  if (width < 0.5) return null;
  const offset = findFreeOpeningOffset(p, near.wall, phase, grid(near.t), width);
  if (offset === null) return null;
  return addOpening(p, near.wall, offset, kind, status, { width, flip: clampToWallSide(near.wall, q) });
}

/** Recale un rectangle sur les murs voisins pour que les pièces s'emboîtent seules. */
export function snapRoomRect(p: Project, level: string, phase: Phase, x: number, y: number, w: number, h: number) {
  let dx = 0.4;
  let dy = 0.4;
  let sx = grid(x);
  let sy = grid(y);
  const nearSpan = (a: number, b: number, c: number, d: number) => Math.min(a, b) < d + 0.4 && Math.max(a, b) > c - 0.4;
  for (const wall of walls(p, level, phase)) {
    const t = wall.thickness / 2;
    if (Math.abs(wall.a.x - wall.b.x) < 0.01 && nearSpan(wall.a.y, wall.b.y, y, y + h)) {
      for (const face of [wall.a.x - t, wall.a.x + t]) {
        for (const candidate of [face, face - w]) {
          if (Math.abs(candidate - x) < dx) {
            dx = Math.abs(candidate - x);
            sx = candidate;
          }
        }
      }
    }
    if (Math.abs(wall.a.y - wall.b.y) < 0.01 && nearSpan(wall.a.x, wall.b.x, x, x + w)) {
      for (const face of [wall.a.y - t, wall.a.y + t]) {
        for (const candidate of [face, face - h]) {
          if (Math.abs(candidate - y) < dy) {
            dy = Math.abs(candidate - y);
            sy = candidate;
          }
        }
      }
    }
  }
  return { x: round(sx), y: round(sy) };
}

export function roomOverlaps(p: Project, level: string, phase: Phase, x: number, y: number, w: number, h: number, ignore?: string): boolean {
  return p.rooms.some((r) => {
    if (r.id === ignore || r.level !== level || r.status === 'demolish' || !visibleIn(r.status, phase)) return false;
    const common = clipToRect(r.points, x + 0.05, y + 0.05, x + w - 0.05, y + h - 0.05);
    return common.length > 2 && polygonArea(common) > 0.001;
  });
}

const SIDE_ORDER = ['south', 'west', 'north', 'east'] as const;

export function placeRoom(p: Project, level: string, phase: Phase, preset: RoomPreset, q: Pt, status: Status, kind: WallKind = 'partition', turn = 0): Room {
  const rot = ((Math.round(turn / 90) % 4) + 4) % 4;
  const w = rot % 2 === 1 ? preset.h : preset.w;
  const h = rot % 2 === 1 ? preset.w : preset.h;
  const wallKind = preset.wallKind ?? kind;
  const s = snapRoomRect(p, level, phase, q.x - w / 2, q.y - h / 2, w, h);
  const beforeWalls = new Set(p.walls.map((x) => x.id));
  const room = addBoxedRoom(p, level, preset.name, s.x, s.y, w, h, preset.material, status, wallKind);
  room.color = preset.color;
  if (preset.wallHeight) {
    for (const wall of p.walls) {
      if (!beforeWalls.has(wall.id)) wall.height = preset.wallHeight;
    }
  }
  if (preset.openings?.length) {
    const levelWallList = p.walls.filter((x) => x.level === level && visibleIn(x.status, phase));
    for (const op of preset.openings) {
      const side = SIDE_ORDER[(SIDE_ORDER.indexOf(op.side) + rot) % 4];
      const mid: Pt =
        side === 'north'
          ? { x: s.x + w / 2, y: s.y }
          : side === 'south'
            ? { x: s.x + w / 2, y: s.y + h }
            : side === 'west'
              ? { x: s.x, y: s.y + h / 2 }
              : { x: s.x + w, y: s.y + h / 2 };
      const hit = nearestWall(levelWallList, mid, (x) => x.thickness / 2 + 0.35);
      if (!hit) continue;
      const len = wallLength(hit.wall);
      const offset = len * (op.offsetRatio ?? 0.5);
      addOpening(p, hit.wall, offset, op.kind, status);
    }
  }
  if (preset.roof) {
    p.roofs.push({
      id: uid('t'),
      level,
      x: s.x,
      y: s.y,
      w,
      d: h,
      kind: preset.roof.kind,
      ridge: w >= h ? 'x' : 'y',
      rise: preset.roof.rise,
      overhang: preset.roof.overhang,
      color: preset.roof.color,
      ...(preset.wallHeight ? { base: preset.wallHeight } : {}),
    });
  }
  return room;
}

export function placePlot(p: Project, preset: PlotPreset, q: Pt, turn = 0): Plot {
  const rot = ((Math.round(turn / 90) % 4) + 4) % 4;
  const w = rot % 2 === 1 ? preset.h : preset.w;
  const h = rot % 2 === 1 ? preset.w : preset.h;
  const x = grid(q.x - w / 2, 0.5);
  const y = grid(q.y - h / 2, 0.5);
  return setPlot(p, rectPoints(x, y, w, h), preset.surface, p.plot?.name);
}

export function placeZone(p: Project, level: string, phase: Phase, preset: ZonePreset, q: Pt, status: Status, turn = 0): OutdoorZone {
  const rot = ((Math.round(turn / 90) % 4) + 4) % 4;
  const w = rot % 2 === 1 ? preset.h : preset.w;
  const h = rot % 2 === 1 ? preset.w : preset.h;
  const s = snapRoomRect(p, level, phase, q.x - w / 2, q.y - h / 2, w, h);
  return addZone(p, preset.name, rectPoints(s.x, s.y, w, h), preset.surface, status, {
    ...(preset.depth !== undefined ? { depth: preset.depth } : {}),
    ...(preset.elevation !== undefined ? { elevation: preset.elevation } : {}),
  });
}

export function zoneAt(p: Project, phase: Phase, q: Pt): OutdoorZone | undefined {
  return p.zones
    .filter((z) => visibleIn(z.status, phase) && pointInPolygon(q, z.points))
    .sort((a, b) => polygonArea(a.points) - polygonArea(b.points))[0];
}

export function placeStair(p: Project, level: string, shape: StairShape, q: Pt, status: Status, turn = 0): Stair {
  const size = shape === 'straight' ? { w: 2.8, d: 0.9 } : shape === 'quarter' ? { w: 2.3, d: 1 } : { w: 2.1, d: 1.8 };
  return addStair(p, level, grid(q.x), grid(q.y), { ...size, shape, rotation: turn, status, steps: shape === 'half' ? 15 : 14 });
}

export function roomAt(p: Project, level: string, phase: Phase, q: Pt): Room | undefined {
  return p.rooms.find((r) => r.level === level && visibleIn(r.status, phase) && pointInPolygon(q, r.points));
}

type WithStatus = { id: string; status: Status };

function statusList(p: Project, ref: Ref): WithStatus[] | null {
  return ref.kind === 'wall' ? p.walls : ref.kind === 'opening' ? p.openings : ref.kind === 'room' ? p.rooms : ref.kind === 'zone' ? p.zones : ref.kind === 'item' ? p.items : ref.kind === 'stair' ? p.stairs : null;
}

/** Retire ce qui est nouveau ; ce qui existait passe à démolir pour garder la trace du chantier. */
export function eraseRef(p: Project, ref: Ref, phase: Phase) {
  if (ref.kind === 'plot') {
    p.plot = undefined;
    return;
  }
  const target = statusList(p, ref)?.find((e) => e.id === ref.id);
  if (!target || target.status === 'new' || phase === 'before') deleteRefs(p, [ref]);
  else target.status = target.status === 'demolish' ? 'existing' : 'demolish';
}

export function rotateRefs(p: Project, refs: Ref[], deg: number, phase: Phase = 'after') {
  for (const r of refs) {
    const list = r.kind === 'item' ? p.items : r.kind === 'stair' ? p.stairs : null;
    const e = list?.find((x) => x.id === r.id);
    if (!e) continue;
    e.rotation = (e.rotation + deg + 360) % 360;
    if (r.kind === 'item') resolveWalls(p, e.level, phase, e as Item, e, false);
  }
}
