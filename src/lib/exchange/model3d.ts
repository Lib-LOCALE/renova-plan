import { rotatePoint } from '../model/geometry';
import type { Item, Model3d, Pt } from '../model/types';
import { uid } from '../model/types';
import type { Baked } from '../three/mesher';

/** Triangles en vrac, y vers le haut, une couleur 0xrrggbb par triangle. */
export interface Soup {
  pos: number[];
  color: number[];
  glass: boolean[];
}

export const MAX_TRIANGLES = 20_000;
const MAX_COLORS = 10;
const FULL = 65535;
const CREASE = Math.cos((42 * Math.PI) / 180);

export const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

/** Fusionne les sommets voisins sur une grille de plus en plus lâche, jusqu'à tenir dans la limite. */
function lighten(s: Soup, limit: number): Soup {
  if (s.color.length <= limit) return s;
  const { min, size } = extent(s.pos);
  const reach = Math.max(...size);
  for (let cells = 260; cells > 8; cells = Math.floor(cells * 0.8)) {
    const step = reach / cells;
    // Chaque case garde la moyenne de ses sommets : la forme reste plus fidèle qu'avec le centre de la case.
    const sums = new Map<number, [number, number, number, number]>();
    const id = (i: number) => {
      const q = [0, 1, 2].map((k) => Math.round((s.pos[i + k] - min[k]) / step));
      return (q[0] * 1024 + q[1]) * 1024 + q[2];
    };
    const ids: number[] = [];
    for (let i = 0; i < s.pos.length; i += 3) {
      const key = id(i);
      ids.push(key);
      const c = sums.get(key);
      if (!c) sums.set(key, [s.pos[i], s.pos[i + 1], s.pos[i + 2], 1]);
      else {
        c[0] += s.pos[i];
        c[1] += s.pos[i + 1];
        c[2] += s.pos[i + 2];
        c[3]++;
      }
    }
    const keep: number[] = [];
    const seen = new Set<string>();
    for (let t = 0; t < s.color.length; t++) {
      const [a, b, c] = [ids[t * 3], ids[t * 3 + 1], ids[t * 3 + 2]];
      if (a === b || b === c || a === c) continue;
      const key = [a, b, c].sort((x, y) => x - y).join();
      if (seen.has(key)) continue;
      seen.add(key);
      keep.push(t);
    }
    if (keep.length > limit) continue;
    const out: Soup = { pos: [], color: [], glass: [] };
    for (const t of keep) {
      for (let k = 0; k < 3; k++) {
        const c = sums.get(ids[t * 3 + k])!;
        out.pos.push(c[0] / c[3], c[1] / c[3], c[2] / c[3]);
      }
      out.color.push(s.color[t]);
      out.glass.push(s.glass[t]);
    }
    return out;
  }
  return { pos: s.pos.slice(0, limit * 9), color: s.color.slice(0, limit), glass: s.glass.slice(0, limit) };
}

function extent(pos: ArrayLike<number>) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) {
    const k = i % 3;
    if (pos[i] < min[k]) min[k] = pos[i];
    if (pos[i] > max[k]) max[k] = pos[i];
  }
  return { min, size: max.map((v, k) => v - min[k]) };
}

const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const away = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Ramène les couleurs à quelques teintes : chaque teinte coûte un appel de rendu. */
function palette(color: number[], area: number[]): { of: number[]; colors: number[] } {
  const bins = new Map<number, number>();
  color.forEach((c, i) => bins.set(c & 0xf0f0f0, (bins.get(c & 0xf0f0f0) ?? 0) + area[i]));
  const picked: number[][] = [];
  for (const [c] of [...bins].sort((a, b) => b[1] - a[1])) {
    const v = rgb(c).map((x) => x + 8);
    if (picked.length < MAX_COLORS && picked.every((p) => away(p, v) > 40)) picked.push(v);
  }
  const sums = picked.map(() => [0, 0, 0, 0]);
  const of = color.map((c, i) => {
    const v = rgb(c);
    let best = 0;
    for (let k = 1; k < picked.length; k++) if (away(picked[k], v) < away(picked[best], v)) best = k;
    const a = area[i] + 1e-9;
    v.forEach((x, k) => (sums[best][k] += x * a));
    sums[best][3] += a;
    return best;
  });
  return { of, colors: sums.map((s) => (s[3] ? (Math.round(s[0] / s[3]) << 16) | (Math.round(s[1] / s[3]) << 8) | Math.round(s[2] / s[3]) : 0)) };
}

function pack(values: Uint16Array): string {
  let bin = '';
  for (let i = 0; i < values.length; i++) bin += String.fromCharCode(values[i] & 255, values[i] >> 8);
  return btoa(bin);
}

function unpack(data: string): Uint16Array {
  const bin = atob(data);
  const out = new Uint16Array(bin.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8);
  return out;
}

/** Contour vu de dessus : l'objet est tramé sur une grille, puis le bord des cases pleines est suivi. */
function silhouette(unit: Float32Array, w: number, d: number): Pt[][] {
  const cell = Math.max(w, d) / 96;
  const nx = Math.max(1, Math.round(w / cell));
  const ny = Math.max(1, Math.round(d / cell));
  const on = new Uint8Array(nx * ny);
  const clampX = (v: number) => Math.max(0, Math.min(nx - 1, v));
  const clampY = (v: number) => Math.max(0, Math.min(ny - 1, v));
  for (let i = 0; i < unit.length; i += 9) {
    const p = [0, 3, 6].map((k) => [(unit[i + k] + 0.5) * nx, (unit[i + k + 2] + 0.5) * ny]);
    // Les bords comptent toujours : une planche vue par la tranche ne contient aucun centre de case.
    for (let e = 0; e < 3; e++) {
      const [a, b] = [p[e], p[(e + 1) % 3]];
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.5) + 1;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        on[clampY(Math.floor(a[1] + (b[1] - a[1]) * t)) * nx + clampX(Math.floor(a[0] + (b[0] - a[0]) * t))] = 1;
      }
    }
    const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
    if (Math.abs(area) < 1e-6) continue;
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    for (let y = clampY(Math.floor(Math.min(...ys))); y <= clampY(Math.floor(Math.max(...ys))); y++) {
      for (let x = clampX(Math.floor(Math.min(...xs))); x <= clampX(Math.floor(Math.max(...xs))); x++) {
        const inside = p.every((a, e) => {
          const b = p[(e + 1) % 3];
          return ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) * area >= 0;
        });
        if (inside) on[y * nx + x] = 1;
      }
    }
  }
  const full = (x: number, y: number) => x >= 0 && y >= 0 && x < nx && y < ny && on[y * nx + x] === 1;
  const next = new Map<number, number[]>();
  const at = (x: number, y: number) => y * (nx + 1) + x;
  const link = (a: number, b: number) => next.set(a, [...(next.get(a) ?? []), b]);
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      if (!full(x, y)) continue;
      if (!full(x, y - 1)) link(at(x, y), at(x + 1, y));
      if (!full(x + 1, y)) link(at(x + 1, y), at(x + 1, y + 1));
      if (!full(x, y + 1)) link(at(x + 1, y + 1), at(x, y + 1));
      if (!full(x - 1, y)) link(at(x, y + 1), at(x, y));
    }
  }
  const loops: { pts: Pt[]; area: number }[] = [];
  while (next.size) {
    const start = next.keys().next().value as number;
    const pts: Pt[] = [];
    let k = start;
    do {
      pts.push({ x: k % (nx + 1), y: Math.floor(k / (nx + 1)) });
      const list = next.get(k)!;
      const to = list.pop()!;
      if (!list.length) next.delete(k);
      k = to;
    } while (k !== start && next.has(k));
    const area = Math.abs(pts.reduce((s, a, i) => s + a.x * pts[(i + 1) % pts.length].y - pts[(i + 1) % pts.length].x * a.y, 0) / 2);
    loops.push({ pts, area });
  }
  const big = Math.max(...loops.map((l) => l.area), 1);
  const round = (v: number) => Math.round(v * 1e4) / 1e4;
  return loops
    .filter((l) => l.area > big * 0.01)
    .map((l) => smooth(l.pts, 1.05).map((q) => ({ x: round(q.x / nx - 0.5), y: round(q.y / ny - 0.5) })))
    .filter((l) => l.length > 2);
}

/** Retire les marches d'escalier de la trame (Douglas et Peucker sur une boucle). */
function smooth(pts: Pt[], tol: number): Pt[] {
  let far = 0;
  pts.forEach((p, i) => {
    if (Math.hypot(p.x - pts[0].x, p.y - pts[0].y) > Math.hypot(pts[far].x - pts[0].x, pts[far].y - pts[0].y)) far = i;
  });
  const line = (from: Pt[]): Pt[] => {
    const a = from[0];
    const b = from[from.length - 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let worst = 0;
    let cut = 0;
    for (let i = 1; i < from.length - 1; i++) {
      const off = Math.abs((b.x - a.x) * (a.y - from[i].y) - (a.x - from[i].x) * (b.y - a.y)) / len;
      if (off > worst) [worst, cut] = [off, i];
    }
    return worst <= tol ? [a] : [...line(from.slice(0, cut + 1)), ...line(from.slice(cut))];
  };
  return [...line(pts.slice(0, far + 1)), ...line([...pts.slice(far), pts[0]])];
}

/** Réduit, colore et range un objet importé. Les cotes données l'emportent sur celles du fichier. */
export function makeModel(name: string, raw: Soup, dims?: { w: number; d: number; h: number }, limit = MAX_TRIANGLES): Model3d {
  if (!raw.color.length || raw.pos.some((v) => !Number.isFinite(v))) throw new Error('Ce fichier ne contient aucun volume lisible.');
  const s = lighten(raw, limit);
  const { min, size } = extent(s.pos);
  // Un objet plat (tapis, cadre) garde une épaisseur minime, sinon il disparaîtrait.
  const span = size.map((v) => Math.max(v, 1e-6));
  const unit = new Float32Array(s.pos.length);
  for (let i = 0; i < s.pos.length; i++) {
    const k = i % 3;
    unit[i] = (s.pos[i] - min[k]) / span[k] - (k === 1 ? 0 : 0.5);
  }
  // Un fichier sans unité écrit souvent des centimètres ou des millimètres.
  const reach = Math.max(...size);
  const unitScale = reach <= 12 ? 1 : reach <= 900 ? 0.01 : 0.001;
  const [w, h, d] = dims ? [dims.w, dims.h, dims.d] : size.map((v) => Math.max(0.01, Math.round(v * unitScale * 1000) / 1000));
  const area = s.color.map((_, t) => {
    const v = (a: number, k: number) => s.pos[t * 9 + a * 3 + k];
    const u = [0, 1, 2].map((k) => v(1, k) - v(0, k));
    const x = [0, 1, 2].map((k) => v(2, k) - v(0, k));
    return Math.hypot(u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]) / 2;
  });
  const { of, colors } = palette(s.color, area);
  const groups = new Map<number, { area: number; tris: number[] }>();
  of.forEach((c, t) => {
    const key = c * 2 + (s.glass[t] ? 1 : 0);
    const g = groups.get(key) ?? { area: 0, tris: [] };
    g.area += area[t];
    g.tris.push(t);
    groups.set(key, g);
  });
  const parts = [...groups]
    .sort((a, b) => (a[0] % 2) - (b[0] % 2) || b[1].area - a[1].area)
    .map(([key, g]) => {
      const q = new Uint16Array(g.tris.length * 9);
      g.tris.forEach((t, i) => {
        for (let k = 0; k < 9; k++) q[i * 9 + k] = Math.round((unit[t * 9 + k] + (k % 3 === 1 ? 0 : 0.5)) * FULL);
      });
      return { color: hex(colors[key >> 1]), ...(key % 2 ? { glass: true } : {}), data: pack(q) };
    });
  return { id: uid('m'), name, w, d, h, parts, outline: silhouette(unit, w, d) };
}

interface Solid {
  pos: Float32Array;
  nor: Float32Array;
}
const solids = new WeakMap<Model3d, Solid[]>();

/** Triangles à la taille du fichier, avec des normales douces sauf sur les arêtes vives. */
function solid(m: Model3d): Solid[] {
  const done = solids.get(m);
  if (done) return done;
  const size = [m.w, m.h, m.d];
  const all = m.parts.map((p) => {
    const q = unpack(p.data);
    const pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) pos[i] = (q[i] / FULL - (i % 3 === 1 ? 0 : 0.5)) * size[i % 3];
    const faces = new Float32Array(q.length / 3);
    const around = new Map<number, number[]>();
    const key = (i: number) => (q[i] * 65536 + q[i + 1]) * 65536 + q[i + 2];
    for (let t = 0; t < q.length / 9; t++) {
      const i = t * 9;
      const u = [pos[i + 3] - pos[i], pos[i + 4] - pos[i + 1], pos[i + 5] - pos[i + 2]];
      const v = [pos[i + 6] - pos[i], pos[i + 7] - pos[i + 1], pos[i + 8] - pos[i + 2]];
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(c[0], c[1], c[2]) || 1;
      for (let k = 0; k < 3; k++) {
        faces[t * 3 + k] = c[k] / l;
        const at = key(i + k * 3);
        const list = around.get(at);
        if (list) list.push(t);
        else around.set(at, [t]);
      }
    }
    const nor = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) {
      const t = Math.floor(i / 9);
      const [fx, fy, fz] = [faces[t * 3], faces[t * 3 + 1], faces[t * 3 + 2]];
      let [x, y, z] = [0, 0, 0];
      for (const o of around.get(key(i))!) {
        if (fx * faces[o * 3] + fy * faces[o * 3 + 1] + fz * faces[o * 3 + 2] < CREASE) continue;
        x += faces[o * 3];
        y += faces[o * 3 + 1];
        z += faces[o * 3 + 2];
      }
      const l = Math.hypot(x, y, z);
      nor.set(l ? [x / l, y / l, z / l] : [fx, fy, fz], i);
    }
    return { pos, nor };
  });
  solids.set(m, all);
  return all;
}

/** Pose un objet importé dans la maquette. Une couleur choisie remplace la teinte dominante. */
export function bakeModel(m: Model3d, it: Item, floor: number, owner: string): Baked {
  const s = [it.w / m.w, it.h / m.h, it.d / m.d];
  const base = floor + (it.elevation ?? 0);
  const c = rotatePoint({ x: 1, y: 0 }, { x: 0, y: 0 }, it.rotation);
  return solid(m).map(({ pos, nor }, part) => {
    const p = new Float32Array(pos.length);
    const n = new Float32Array(pos.length);
    const idx = new Uint32Array(pos.length / 3);
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i] * s[0];
      const z = pos[i + 2] * s[2];
      p[i] = it.x + x * c.x - z * c.y;
      p[i + 1] = base + pos[i + 1] * s[1];
      p[i + 2] = it.y + x * c.y + z * c.x;
      const [nx, ny, nz] = [nor[i] / s[0], nor[i + 1] / s[1], nor[i + 2] / s[2]];
      const l = Math.hypot(nx, ny, nz) || 1;
      n[i] = (nx * c.x - nz * c.y) / l;
      n[i + 1] = ny / l;
      n[i + 2] = (nx * c.y + nz * c.x) / l;
      idx[i / 3] = i / 3;
    }
    const { color, glass } = m.parts[part];
    return { key: glass ? 'glass' : `model:${part === 0 && it.color ? it.color : color}`, pos: p, nor: n, uv: new Float32Array((pos.length / 3) * 2), idx, owner };
  });
}
