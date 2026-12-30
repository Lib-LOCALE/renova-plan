import { shapeOf } from './catalog';
import { boxCorners, bounds, dist, pointInPolygon, rotatePoint, wallLength } from './geometry';
import type { Item, Phase, Project, Pt } from './types';
import { visibleIn } from './types';

/* Diamètres d'après le calepin plomberie de la CAPEB (DTU 60.1 et 60.11). Les tracés sont une proposition le long des murs. */

export type Pipe = 'cold' | 'hot' | 'waste';

export interface Fixture {
  item: Item;
  cold?: string;
  hot?: string;
  /** Diamètre d'évacuation, en millimètres. */
  waste?: number;
}

const PER = { small: '16×1,8', bath: '20×2,3' };

/** Ce que demande un appareil sanitaire ou ménager. */
export function fixtureOf(it: Item): Fixture | null {
  const s = shapeOf(it.kind);
  const f = (waste: number, cold?: string, hot?: string): Fixture => ({ item: it, cold, hot, waste });
  if (/^(seche-linge|dryer)/.test(it.kind)) return null;
  if (it.kind === 'laundry-tower' || /^(washer|x-lave-linge)/.test(s)) return f(40, PER.small);
  if (/^cui-lv/.test(s) || /^lv-integrable/.test(it.kind)) return f(40, PER.small);
  if (/^(toilet|sdb-wc|x-bati)/.test(s)) return f(100, PER.small);
  if (/^(bathtub|sdb-baignoire|x-baignoire)/.test(s)) return f(40, PER.bath, PER.bath);
  if (/^(shower|sdb-bac|sdb-italienne|sdb-cabine)/.test(s)) return f(40, PER.small, PER.small);
  if (/^(sink-unit|cui-bas-evier|x-evier)/.test(s)) return f(40, PER.small, PER.small);
  if (/^(basin|handbasin|sdb-vasque|sdb-double-vasque|sdb-lave-mains|sdb-bidet)/.test(s)) return f(32, PER.small, PER.small);
  if (isHeater(it)) return { item: it, cold: PER.bath };
  return null;
}

/** Produit l'eau chaude : ballon ou chaudière. */
export const isHeater = (it: Item) => /^x-(ballon|chaudiere)/.test(shapeOf(it.kind));
export const isInlet = (it: Item) => it.kind === 'eau-arrivee';
export const isStack = (it: Item) => it.kind === 'eau-chute';

export interface Run {
  pipe: Pipe;
  points: Pt[];
  /** Diamètre d'évacuation, en millimètres. */
  size?: number;
}

export interface Branch {
  item: Item;
  /** Longueur jusqu'à l'arrivée, au ballon ou à la chute, en mètres. */
  cold?: number;
  hot?: number;
  waste?: number;
  size?: number;
}

export interface WaterNet {
  runs: Run[];
  branches: Branch[];
  length: { cold: number; hot: number; waste: Record<number, number> };
}

export interface WaterReport {
  fixtures: Fixture[];
  missing: ('inlet' | 'heater' | 'stack')[];
}

const present = (p: Project, phase: Phase) => p.items.filter((i) => visibleIn(i.status, phase));

export function waterReport(p: Project, phase: Phase): WaterReport {
  const items = present(p, phase);
  const fixtures = items.map(fixtureOf).filter((f): f is Fixture => !!f);
  const missing: WaterReport['missing'] = [];
  if (fixtures.length) {
    if (!items.some(isInlet)) missing.push('inlet');
    if (fixtures.some((f) => f.hot) && !items.some(isHeater)) missing.push('heater');
    if (fixtures.some((f) => f.waste) && !items.some(isStack)) missing.push('stack');
  }
  return { fixtures, missing };
}

const STEP = 0.1;
/** Décalage des tuyaux par rapport à l'axe, pour les lire côte à côte. */
const SHIFT: Record<Pipe, number> = { cold: -0.05, hot: 0.05, waste: 0 };

/** Tas binaire : le parcours lit toujours la case la moins chère. */
class Heap {
  private k: number[] = [];
  private v: number[] = [];
  get size() { return this.k.length; }
  push(key: number, value: number) {
    const { k, v } = this;
    let i = k.length;
    k.push(key);
    v.push(value);
    while (i) {
      const up = (i - 1) >> 1;
      if (k[up] <= key) break;
      k[i] = k[up]; v[i] = v[up];
      i = up;
    }
    k[i] = key; v[i] = value;
  }
  pop(): [number, number] {
    const { k, v } = this;
    const top: [number, number] = [k[0], v[0]];
    const key = k.pop()!;
    const value = v.pop()!;
    const n = k.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= key) break;
        k[i] = k[c]; v[i] = v[c];
        i = c;
      }
      k[i] = key; v[i] = value;
    }
    return top;
  }
}

/** Côté mur d'un appareil : là où arrivent ses tuyaux. */
const back = (it: Item): Pt => {
  const f = rotatePoint({ x: 0, y: -it.d / 2 + 0.05 }, { x: 0, y: 0 }, it.rotation);
  return isStack(it) || isInlet(it) ? { x: it.x, y: it.y } : { x: it.x + f.x, y: it.y + f.y };
};

/** Tracé des tuyaux d'un niveau : ils longent les murs, se rejoignent et passent les cloisons au plus court. */
export function waterNet(p: Project, level: string, phase: Phase): WaterNet {
  const net: WaterNet = { runs: [], branches: [], length: { cold: 0, hot: 0, waste: {} } };
  const items = present(p, phase);
  const fixtures = items.filter((i) => i.level === level).map(fixtureOf).filter((f): f is Fixture => !!f);
  if (!fixtures.length) return net;
  // Une colonne montante garde sa place d'un étage à l'autre.
  const near = (f: (i: Item) => boolean) => {
    const all = items.filter(f);
    const here = all.filter((i) => i.level === level);
    return here.length ? here : all;
  };
  const sources = { cold: near(isInlet), hot: near(isHeater), waste: near(isStack) };
  const pts = [...fixtures.map((f) => f.item), ...sources.cold, ...sources.hot, ...sources.waste].flatMap(boxCorners);
  const walls = p.walls.filter((w) => w.level === level && visibleIn(w.status, phase) && !['fence', 'hedge', 'low-wall'].includes(w.kind));
  const rooms = p.rooms.filter((r) => r.level === level && visibleIn(r.status, phase));
  for (const r of rooms) pts.push(...r.points);
  const box = bounds(pts);
  const x0 = box.minX - 0.5;
  const y0 = box.minY - 0.5;
  // Un grand terrain garde un pas plus large plutôt qu'un calcul sans fin.
  const step = Math.max(STEP, Math.sqrt(((box.w + 1) * (box.h + 1)) / 60000));
  const W = Math.ceil((box.w + 1) / step) + 1;
  const H = Math.ceil((box.h + 1) / step) + 1;
  const at = (q: Pt) => Math.min(H - 1, Math.max(0, Math.round((q.y - y0) / step))) * W + Math.min(W - 1, Math.max(0, Math.round((q.x - x0) / step)));
  const pos = (c: number): Pt => ({ x: x0 + (c % W) * step, y: y0 + Math.floor(c / W) * step });

  // Le long d'un mur coûte peu ; le milieu d'une pièce et le dehors, beaucoup ; un mur se perce, sans le suivre dedans.
  const cost = new Float32Array(W * H).fill(9);
  for (const r of rooms) {
    const b = bounds(r.points);
    for (let j = Math.max(0, Math.floor((b.minY - y0) / step)); j <= Math.min(H - 1, Math.ceil((b.maxY - y0) / step)); j++) {
      for (let i = Math.max(0, Math.floor((b.minX - x0) / step)); i <= Math.min(W - 1, Math.ceil((b.maxX - x0) / step)); i++) {
        if (pointInPolygon({ x: x0 + i * step, y: y0 + j * step }, r.points)) cost[j * W + i] = 3.5;
      }
    }
  }
  const band = (reach: (t: number) => number, value: number, over: (c: number) => boolean) => {
    for (const w of walls) {
      const len = wallLength(w) || 1;
      const b = bounds([w.a, w.b]);
      const m = reach(w.thickness);
      for (let j = Math.max(0, Math.floor((b.minY - m - y0) / step)); j <= Math.min(H - 1, Math.ceil((b.maxY + m - y0) / step)); j++) {
        for (let i = Math.max(0, Math.floor((b.minX - m - x0) / step)); i <= Math.min(W - 1, Math.ceil((b.maxX + m - x0) / step)); i++) {
          const q = pos(j * W + i);
          const u = Math.min(1, Math.max(0, ((q.x - w.a.x) * (w.b.x - w.a.x) + (q.y - w.a.y) * (w.b.y - w.a.y)) / (len * len)));
          if (dist(q, { x: w.a.x + (w.b.x - w.a.x) * u, y: w.a.y + (w.b.y - w.a.y) * u }) <= m && over(j * W + i)) cost[j * W + i] = value;
        }
      }
    }
  };
  band((t) => t / 2 + 0.16, 1, (c) => cost[c] === 3.5);
  band((t) => t / 2, 5, () => true);

  const route = (pipe: Pipe, targets: { f: Fixture; size?: number }[], from: Item[]) => {
    if (!targets.length || !from.length) return;
    /** Distance réelle de chaque case du réseau jusqu'à sa source. */
    const tree = new Map<number, number>();
    for (const s of from) tree.set(at(back(s)), 0);
    const waiting = new Map<number, { f: Fixture; size?: number }[]>();
    for (const x of targets) {
      const c = at(back(x.f.item));
      waiting.set(c, [...(waiting.get(c) ?? []), x]);
    }
    const left = [...waiting.keys()].sort((a, b) => {
      const size = (c: number) => Math.max(...waiting.get(c)!.map((x) => x.size ?? 0));
      const d = (c: number) => Math.min(...from.map((s) => dist(back(s), pos(c))));
      return size(b) - size(a) || d(a) - d(b);
    });
    for (const goal of left) {
      const best = new Float32Array(W * H).fill(Infinity);
      const prev = new Int32Array(W * H).fill(-1);
      // Les cases gardent leur direction : un tuyau droit vaut mieux que dix coudes.
      const heap = new Heap();
      best[goal] = 0;
      heap.push(0, goal);
      let hit = tree.has(goal) ? goal : -1;
      while (heap.size && hit < 0) {
        const [k, c] = heap.pop();
        if (k > best[c] + 1e-4) continue;
        if (tree.has(c)) {
          hit = c;
          break;
        }
        const cx = c % W;
        for (const d of [1, -1, W, -W]) {
          const nx = c + d;
          if (nx < 0 || nx >= W * H || (d === 1 && cx === W - 1) || (d === -1 && cx === 0)) continue;
          const turn = prev[c] >= 0 && c - prev[c] !== d ? 1.5 : 0;
          const g = k + cost[nx] + turn;
          if (g < best[nx]) {
            best[nx] = g;
            prev[nx] = c;
            heap.push(g, nx);
          }
        }
      }
      if (hit < 0) continue;
      const cells = [hit];
      while (cells.at(-1) !== goal) cells.push(prev[cells.at(-1)!]);
      const base = tree.get(hit)!;
      cells.forEach((c, i) => tree.has(c) || tree.set(c, base + i * step));
      const length = (cells.length - 1) * step;
      const size = Math.max(...waiting.get(goal)!.map((x) => x.size ?? 0));
      if (cells.length > 1) {
        const line = cells.map(pos).filter((q, i, a) => !i || i === a.length - 1 || Math.abs((q.x - a[i - 1].x) * (a[i + 1].y - q.y) - (q.y - a[i - 1].y) * (a[i + 1].x - q.x)) > 1e-9);
        net.runs.push({ pipe, points: line.map((q) => ({ x: q.x + SHIFT[pipe], y: q.y + SHIFT[pipe] })), ...(size ? { size } : {}) });
      }
      if (pipe === 'waste') net.length.waste[size] = (net.length.waste[size] ?? 0) + length;
      else net.length[pipe] += length;
      for (const { f } of waiting.get(goal)!) {
        const b = net.branches.find((x) => x.item.id === f.item.id) ?? (net.branches.push({ item: f.item }), net.branches.at(-1)!);
        b[pipe] = tree.get(goal)!;
        if (size) b.size = size;
      }
    }
  };
  route('cold', fixtures.filter((f) => f.cold).map((f) => ({ f })), sources.cold);
  route('hot', fixtures.filter((f) => f.hot).map((f) => ({ f })), sources.hot);
  route('waste', fixtures.filter((f) => f.waste).map((f) => ({ f, size: f.waste })), sources.waste);
  return net;
}

/** Chute minimale sur une évacuation : 1 cm par mètre. */
export const wasteDrop = (length: number) => length * 0.01;
