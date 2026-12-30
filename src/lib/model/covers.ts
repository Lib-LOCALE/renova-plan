import { add, lerp, mul, pointInPolygon, wallDir, wallLength, wallNormal } from './geometry';
import { isOutdoorWall } from './catalog';
import { areaUnder, roomSlopes } from './roof';
import type { Project, Pt, Room, Wall, WallCover } from './types';

/** Revêtements de mur vendus au m², pose comprise. La peinture est à part : « paint:#rrggbb ». */
export const WALL_COVERS: { id: string; label: string; color: string }[] = [
  { id: 'metro', label: 'Carreaux métro', color: '#eef0ee' },
  { id: 'zellige', label: 'Zellige vert', color: '#5f8f7c' },
  { id: 'tile', label: 'Faïence claire', color: '#d8d6cf' },
  { id: 'slate', label: 'Ardoise', color: '#59636b' },
  { id: 'terracotta', label: 'Terre cuite', color: '#bd6f4c' },
  { id: 'brick', label: 'Briquettes', color: '#a9604a' },
  { id: 'slats', label: 'Tasseaux de bois', color: '#b98a55' },
  { id: 'concrete', label: 'Béton ciré', color: '#a9abaa' },
];

/** Teintes de peinture proposées ; toute autre couleur se choisit à la main. */
export const WALL_PAINTS: { color: string; label: string }[] = [
  { color: '#f4efe4', label: 'Blanc cassé' },
  { color: '#e6d8c3', label: 'Lin' },
  { color: '#d9b99b', label: 'Sable rosé' },
  { color: '#c97b5a', label: 'Terracotta' },
  { color: '#8e3b34', label: 'Brique' },
  { color: '#dba84a', label: 'Ocre' },
  { color: '#a9b69a', label: 'Sauge' },
  { color: '#5d7360', label: 'Vert olive' },
  { color: '#2f4f45', label: 'Vert sapin' },
  { color: '#9db7c4', label: 'Bleu brume' },
  { color: '#3d6078', label: 'Bleu canard' },
  { color: '#26374d', label: 'Bleu nuit' },
  { color: '#b7b2a8', label: 'Gris perle' },
  { color: '#5a5a58', label: 'Gris anthracite' },
];

export const isPaint = (key: string) => key.startsWith('paint:');
export const textureId = (key: string) => (key.startsWith('tex:') ? key.slice(4) : null);
export const textureOf = (p: Project, key: string) => p.textures?.find((x) => x.id === textureId(key));

export function coverColor(key: string): string {
  return isPaint(key) ? key.slice(6) : (WALL_COVERS.find((c) => c.id === key)?.color ?? '#b7aa96');
}

/** Portion d'une face de mur, bordée par une seule pièce ou par l'extérieur. */
export interface WallPart {
  from: number;
  to: number;
  room?: Room;
  /** Revêtement choisi pour cette face, sur tout ou partie de la hauteur. */
  cover?: WallCover;
  /** Revêtement du reste de la face : celui des murs de la pièce. */
  rest?: string;
}

/** Découpe une face selon les pièces qui la touchent. `side` : 1 du côté de la normale du mur, -1 de l'autre. */
export function wallParts(w: Wall, side: 1 | -1, rooms: Room[]): WallPart[] {
  const len = wallLength(w);
  const d = wallDir(w);
  const n = wallNormal(w);
  const off = w.thickness / 2 + 0.06;
  const cuts = new Set([0, len]);
  for (const r of rooms) {
    for (const q of r.points) {
      const v = { x: q.x - w.a.x, y: q.y - w.a.y };
      const t = v.x * d.x + v.y * d.y;
      if (t > 0.02 && t < len - 0.02 && Math.abs(v.x * n.x + v.y * n.y) <= off + 0.05) cuts.add(t);
    }
  }
  const at = [...cuts].sort((a, b) => a - b);
  const out: WallPart[] = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const q = add(add(w.a, mul(d, (at[i] + at[i + 1]) / 2)), mul(n, side * off));
    const room = rooms.find((r) => pointInPolygon(q, r.points));
    const last = out.at(-1);
    if (last && last.room === room) last.to = at[i + 1];
    else {
      const cover = room ? room.covers?.[w.id] : w.covers?.[side > 0 ? 'front' : 'back'];
      out.push({ from: at[i], to: at[i + 1], room, cover, rest: room?.wall });
    }
  }
  return out;
}

/** Mur visé par un point du plan, et le côté où il se trouve. */
export function faceAt(walls: Wall[], q: Pt, margin = 0.1): { wall: Wall; side: 1 | -1; along: number } | null {
  let best: { wall: Wall; side: 1 | -1; along: number } | null = null;
  let near = Infinity;
  for (const w of walls) {
    if (isOutdoorWall(w.kind)) continue;
    const d = wallDir(w);
    const v = { x: q.x - w.a.x, y: q.y - w.a.y };
    const along = v.x * d.x + v.y * d.y;
    const across = -v.x * d.y + v.y * d.x;
    const t = w.thickness / 2;
    const gap = Math.max(0, Math.abs(across) - t, -along - t, along - wallLength(w) - t);
    if (gap <= margin && gap < near) {
      near = gap;
      best = { wall: w, side: across >= 0 ? 1 : -1, along };
    }
  }
  return best;
}

/** Applique un revêtement à la face visée, ou à tous les murs de la pièce visée. Clé vide : retour à l'enduit. */
export function applyCover(p: Project, walls: Wall[], rooms: Room[], q: Pt, key: string): { kind: 'wall' | 'room'; id: string } | null {
  const face = faceAt(walls, q);
  if (face) {
    const part = wallParts(face.wall, face.side, rooms).find((x) => face.along <= x.to + 1e-6) ?? wallParts(face.wall, face.side, rooms).at(-1);
    setCover(face.wall, face.side, part?.room, key ? { key } : null);
    return { kind: 'wall', id: face.wall.id };
  }
  const room = rooms.find((r) => pointInPolygon(q, r.points));
  if (!room) return null;
  room.wall = key || undefined;
  room.covers = undefined;
  return { kind: 'room', id: room.id };
}

export function setCover(w: Wall, side: 1 | -1, room: Room | undefined, cover: WallCover | null) {
  if (room) {
    const { [w.id]: _, ...others } = room.covers ?? {};
    // Une pièce peinte garde un mur blanc si on l'a demandé.
    const next = cover ?? (room.wall ? { key: 'plaster' } : null);
    room.covers = next ? { ...others, [w.id]: next } : others;
  } else {
    const face = side > 0 ? 'front' : 'back';
    w.covers = { ...w.covers, [face]: cover ?? undefined };
  }
}

/** Surface des murs d'une pièce par revêtement ; « paint » réunit la peinture et l'enduit. */
export function roomCoverAreas(p: Project, r: Room, total: number, ceiling: number): Map<string, number> {
  const out = new Map<string, number>();
  const put = (key: string, area: number) => {
    const k = isPaint(key) || key === 'plaster' ? 'paint' : key;
    out.set(k, (out.get(k) ?? 0) + area);
  };
  let left = total;
  const slopes = roomSlopes(p, r, ceiling);
  if (r.covers) {
    for (const w of p.walls) {
      const cover = r.covers[w.id];
      if (!cover || w.level !== r.level || w.status === 'demolish') continue;
      const y0 = Math.max(0, cover.bottom ?? 0);
      const y1 = Math.min(ceiling, cover.top ?? ceiling);
      for (const side of [1, -1] as const) {
        for (const part of wallParts(w, side, [r])) {
          if (part.room !== r) continue;
          let area = areaUnder(slopes, lerp(w.a, w.b, part.from / wallLength(w)), lerp(w.a, w.b, part.to / wallLength(w)), y0, y1);
          for (const o of p.openings) {
            if (o.wall !== w.id || o.status === 'demolish') continue;
            const wide = Math.min(part.to, o.offset + o.width / 2) - Math.max(part.from, o.offset - o.width / 2);
            const high = Math.min(y1, o.sill + o.height) - Math.max(y0, o.sill);
            if (wide > 0 && high > 0) area -= wide * high;
          }
          area = Math.min(left, Math.max(0, area));
          left -= area;
          put(cover.key, area);
        }
      }
    }
  }
  if (left > 1e-6) put(r.wall ?? 'plaster', left);
  return out;
}

