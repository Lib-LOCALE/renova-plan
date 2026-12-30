import { catalogEntry, isElectrical, isOutdoorWall, itemElevation, restsOnTop, shapeOf } from './catalog';
import { boxCorners, dist, mul, add, pointInPolygon, projectOnWall, round, wallDir, wallLength, wallNormal, wallOpenings, wallPolygon } from './geometry';
import type { Item, Opening, Phase, Project, Pt, Wall } from './types';
import { visibleIn } from './types';

export interface Box2D {
  x: number;
  y: number;
  w: number;
  d: number;
  rotation: number;
}

export const WALL_CLEARANCE = 0.015;
export const WALL_SNAP = 0.14;
export const ITEM_SNAP = 0.07;
export const ITEM_GAP = 0.01;
/** Une estrade porte les meubles, comme un tapis. */
export const FLOOR_FLAT = new Set(['rug', 'ikea-stoense-tapis', 'platform']);
const OVERHEAD = new Set(['heat-pump', 'panel']);
const overhead = (kind: string) => OVERHEAD.has(shapeOf(kind));
const isCanopy = (kind: string) => !!catalogEntry(kind).canopy;
const SWING_DOORS = new Set(['door', 'double-door', 'entry-door', 'french-window', 'gate', 'wicket']);

/** Vérifie si deux éléments se recouvrent verticalement (marge de 2 cm pour pose superposée). */
export function verticalOverlap(a: Item, b: Item): boolean {
  const a0 = itemElevation(a);
  const b0 = itemElevation(b);
  return a0 < b0 + b.h - 0.02 && b0 < a0 + a.h - 0.02;
}

function axes(box: Box2D): [Pt, Pt] {
  const r = (box.rotation * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

/** Demi-emprise projetée d'une boîte orientée sur un axe unitaire. */
export function halfExtent(box: Box2D, axis: Pt): number {
  const [ex, ey] = axes(box);
  return (box.w / 2) * Math.abs(ex.x * axis.x + ex.y * axis.y) + (box.d / 2) * Math.abs(ey.x * axis.x + ey.y * axis.y);
}

/** Test SAT 2D entre deux rectangles orientés ; retourne le recouvrement et le vecteur d'extraction de a. */
export function obbOverlap(a: Box2D, b: Box2D): { overlap: number; mtv: Pt } | null {
  let minOverlap = Infinity;
  let bestAxis: Pt = { x: 1, y: 0 };
  for (const ax of [...axes(a), ...axes(b)]) {
    const dc = (a.x - b.x) * ax.x + (a.y - b.y) * ax.y;
    const pen = halfExtent(a, ax) + halfExtent(b, ax) - Math.abs(dc);
    if (pen <= 0) return null;
    if (pen < minOverlap) {
      minOverlap = pen;
      const sign = dc >= 0 ? 1 : -1;
      bestAxis = { x: ax.x * sign, y: ax.y * sign };
    }
  }
  return { overlap: minOverlap, mtv: mul(bestAxis, minOverlap) };
}

/** Zone orientée balayée par le ou les vantaux d'une porte battante. */
export function doorSwingBox(w: Wall, o: Opening): (Box2D & { pts: Pt[] }) | null {
  if (!SWING_DOORS.has(o.kind)) return null;
  const len = wallLength(w);
  if (len < 1e-4) return null;
  const d = wallDir(w);
  const n = wallNormal(w);
  const side = o.flip ? -1 : 1;
  const twoLeaves = o.kind === 'double-door' || o.kind === 'gate' || (o.kind === 'french-window' && o.width > 1.1);
  const swing = Math.max(0.25, (twoLeaves ? o.width / 2 : o.width) - 0.05);
  const clearW = Math.max(0.3, o.width - 0.1);
  const c = add(add(w.a, mul(d, o.offset)), mul(n, side * (w.thickness / 2 + swing / 2)));
  const rotation = (Math.atan2(d.y, d.x) * 180) / Math.PI;
  const box: Box2D = { x: c.x, y: c.y, w: clearW, d: swing, rotation };
  return { ...box, pts: boxCorners(box) };
}

/** Repousse le meuble hors des murs et l'aimante proprement (y compris dans les angles) du côté de refPt. */
export function resolveWalls(p: Project, level: string, phase: Phase, box: Box2D, refPt: Pt, snap: boolean) {
  const walls = p.walls.filter((w) => w.level === level && visibleIn(w.status, phase));
  for (let pass = 0; pass < 4; pass++) {
    for (const w of walls) {
      const len = wallLength(w);
      if (len < 1e-4) continue;
      const d = wallDir(w);
      const n = wallNormal(w);
      const t = (box.x - w.a.x) * d.x + (box.y - w.a.y) * d.y;
      const alongHalf = halfExtent(box, d);
      const extEnd = w.thickness / 2;
      if (t < -alongHalf - extEnd || t > len + alongHalf + extEnd) continue;
      const perpHalf = halfExtent(box, n);
      const minClear = w.thickness / 2 + WALL_CLEARANCE + perpHalf;
      const refSigned = (refPt.x - w.a.x) * n.x + (refPt.y - w.a.y) * n.y;
      const curSigned = (box.x - w.a.x) * n.x + (box.y - w.a.y) * n.y;
      const side = Math.abs(refSigned) > 1e-4 ? (refSigned >= 0 ? 1 : -1) : curSigned >= 0 ? 1 : -1;
      const distFromCenter = curSigned * side;
      const onWallBody = t >= -0.02 && t <= len + 0.02;
      if (!onWallBody) {
        if (distFromCenter < minClear) {
          const dPen = Math.min(t + alongHalf + extEnd, len + extEnd + alongHalf - t);
          const nPen = minClear - distFromCenter;
          if (dPen < nPen) {
            const dSign = t < len / 2 ? -1 : 1;
            box.x += d.x * dSign * (dPen + WALL_CLEARANCE);
            box.y += d.y * dSign * (dPen + WALL_CLEARANCE);
          } else {
            box.x += n.x * side * nPen;
            box.y += n.y * side * nPen;
          }
        }
        continue;
      }
      const snapMax = w.thickness / 2 + WALL_SNAP + perpHalf;
      if (distFromCenter < minClear || (snap && distFromCenter <= snapMax)) {
        const shift = minClear - distFromCenter;
        box.x += n.x * side * shift;
        box.y += n.y * side * shift;
      }
    }
  }
  box.x = round(box.x);
  box.y = round(box.y);
}

/** Les caissons de cuisine se touchent ; les autres meubles gardent un léger jeu. */
export const itemGap = (a: string, b: string) => (catalogEntry(a).group === 'Cuisine' && catalogEntry(b).group === 'Cuisine' ? 0.002 : ITEM_GAP);

/** Pose une plaque, un évier ou un micro-ondes à la hauteur exacte du meuble qui se trouve dessous. */
export function restOnSupport(p: Project, phase: Phase, item: Item) {
  if (!restsOnTop(item.kind)) return;
  let top = 0;
  for (const o of p.items) {
    if (o.id === item.id || o.level !== item.level || !visibleIn(o.status, phase) || restsOnTop(o.kind) || isElectrical(o.kind)) continue;
    const y = itemElevation(o) + o.h;
    if (y < 0.4 || y > 1.3 || y <= top) continue;
    if (pointInPolygon(item, boxCorners(o))) top = y;
  }
  if (top) item.elevation = round(top);
}

/** Repousse ou aimante un meuble au sol contre les autres meubles, puis recale contre les murs. */
export function snapToItems(p: Project, level: string, phase: Phase, item: Item, ignoreIds: string[] = []) {
  if (FLOOR_FLAT.has(item.kind) || isElectrical(item.kind) || isCanopy(item.kind) || catalogEntry(item.kind).mount === 'ceiling') return;
  const ignore = new Set(ignoreIds);
  const others = p.items.filter(
    (o) =>
      o.level === level &&
      visibleIn(o.status, phase) &&
      !ignore.has(o.id) &&
      !FLOOR_FLAT.has(o.kind) &&
      !overhead(o.kind) &&
      !isElectrical(o.kind) &&
      !isCanopy(o.kind) &&
      catalogEntry(o.kind).mount !== 'ceiling' &&
      verticalOverlap(item, o),
  );
  for (const o of others) {
    const gap = itemGap(item.kind, o.kind);
    const hit = obbOverlap(item, o);
    if (hit) {
      const k = (hit.overlap + gap) / Math.max(hit.overlap, 1e-6);
      item.x += hit.mtv.x * k;
      item.y += hit.mtv.y * k;
      resolveWalls(p, level, phase, item, item, false);
      continue;
    }
    const [ex, ey] = axes(o);
    for (const [ax, perp] of [[ex, ey], [ey, ex]] as [Pt, Pt][]) {
      const dc = (item.x - o.x) * ax.x + (item.y - o.y) * ax.y;
      const dp = Math.abs((item.x - o.x) * perp.x + (item.y - o.y) * perp.y);
      const perpOverlap = halfExtent(item, perp) + halfExtent(o, perp) - dp;
      if (perpOverlap <= 0.05) continue;
      const touch = halfExtent(item, ax) + halfExtent(o, ax) + gap;
      const distGap = Math.abs(Math.abs(dc) - touch);
      if (distGap <= ITEM_SNAP) {
        const sign = dc >= 0 ? 1 : -1;
        const shift = sign * touch - dc;
        item.x += ax.x * shift;
        item.y += ax.y * shift;
        resolveWalls(p, level, phase, item, item, false);
        break;
      }
    }
  }
  item.x = round(item.x);
  item.y = round(item.y);
}

export interface CollisionInfo {
  kind: 'wall' | 'door' | 'item';
  reason: string;
  zone: Pt[];
}

/** Vérifie si un meuble chevauche un mur, bloque une porte ou chevauche un autre meuble. */
export function checkItemCollision(p: Project, level: string, phase: Phase, item: Item, ignoreIds: string[] = []): CollisionInfo | null {
  // Un poteau ou un coffrage se fond dans les murs.
  if (catalogEntry(item.kind).group === 'Structure') return null;
  if (FLOOR_FLAT.has(item.kind) || isElectrical(item.kind) || overhead(item.kind) || isCanopy(item.kind) || catalogEntry(item.kind).mount === 'ceiling') return null;
  const walls = p.walls.filter((w) => w.level === level && visibleIn(w.status, phase));
  for (const w of walls) {
    if (isCanopy(item.kind) && isOutdoorWall(w.kind)) continue;
    const len = wallLength(w);
    if (len < 1e-4) continue;
    const d = wallDir(w);
    const mid = add(w.a, mul(d, len / 2));
    const wallBox: Box2D = { x: mid.x, y: mid.y, w: len, d: w.thickness, rotation: (Math.atan2(d.y, d.x) * 180) / Math.PI };
    if ((obbOverlap(item, wallBox)?.overlap ?? 0) > 0.01) {
      return { kind: 'wall', reason: 'Chevauche un mur', zone: wallPolygon(w, 0, len) };
    }
  }
  if (itemElevation(item) < 2.04) {
    for (const w of walls) {
      for (const o of wallOpenings(p, w.id, phase)) {
        const sw = doorSwingBox(w, o);
        if (sw && (obbOverlap(item, sw)?.overlap ?? 0) > 0.02) {
          return { kind: 'door', reason: "Bloque l'ouverture d'une porte", zone: sw.pts };
        }
      }
    }
  }
  const ignore = new Set(ignoreIds);
  for (const o of p.items) {
    if (
      o.level !== level ||
      !visibleIn(o.status, phase) ||
      ignore.has(o.id) ||
      FLOOR_FLAT.has(o.kind) ||
      overhead(o.kind) ||
      isElectrical(o.kind) ||
      isCanopy(o.kind) ||
      catalogEntry(o.kind).mount === 'ceiling' ||
      !verticalOverlap(item, o)
    ) {
      continue;
    }
    if ((obbOverlap(item, o)?.overlap ?? 0) > 0.02) {
      return { kind: 'item', reason: 'Chevauche un autre meuble', zone: boxCorners(o) };
    }
  }
  return null;
}

/** Renvoie l'offset libre le plus proche pouvant accueillir une ouverture sur ce mur, ou null s'il n'y a plus de place. */
export function findFreeOpeningOffset(
  p: Project,
  wall: Wall,
  phase: Phase,
  desiredOffset: number,
  width: number,
  ignoreOpeningId?: string,
): number | null {
  const len = wallLength(wall);
  const endMargin = 0.02;
  const gap = 0.04;
  if (width > len - 2 * endMargin + 1e-6) return null;
  const others = wallOpenings(p, wall.id, phase).filter((o) => o.id !== ignoreOpeningId);
  let cursor = endMargin;
  const intervals: [number, number][] = [];
  for (const o of others) {
    const start = o.offset - o.width / 2 - gap;
    if (start - cursor >= width - 1e-6) intervals.push([cursor + width / 2, start - width / 2]);
    cursor = Math.max(cursor, o.offset + o.width / 2 + gap);
  }
  const tail = len - endMargin;
  if (tail - cursor >= width - 1e-6) intervals.push([cursor + width / 2, tail - width / 2]);
  if (!intervals.length) return null;
  let best = intervals[0][0];
  let bestDist = Infinity;
  for (const [minC, maxC] of intervals) {
    const cand = Math.max(minC, Math.min(maxC, desiredOffset));
    const d = Math.abs(cand - desiredOffset);
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  return round(best);
}

export function clampToWallSide(w: Wall, q: Pt): boolean {
  const n = wallNormal(w);
  const r = projectOnWall(w, q);
  return (q.x - r.point.x) * n.x + (q.y - r.point.y) * n.y < 0;
}

export { dist };
