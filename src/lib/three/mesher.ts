import * as THREE from 'three';
import type { Plane } from '../model/roof';
import type { Pt } from '../model/types';

export interface Faces {
  top?: string;
  bottom?: string;
  front?: string;
  back?: string;
  ends?: string;
}

interface Bucket {
  pos: number[];
  nor: number[];
  uv: number[];
  idx: number[];
  owners: (string | undefined)[];
}

type V3 = [number, number, number];

/** Géométrie figée d'un meuble, prête à être recopiée sans recalcul. */
interface Chunk {
  key: string;
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
  idx: Uint32Array;
  owner: string | undefined;
}
export type Baked = Chunk[];

const crossN = (a: V3, b: V3, c: V3): V3 => {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const z = ux * vy - uy * vx;
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

const BLOB = new THREE.IcosahedronGeometry(1, 3);

/** Regroupe toute la géométrie par matériau : peu d'appels de rendu, sélection par triangle. */
export class Mesher {
  buckets = new Map<string, Bucket>();
  owner: string | undefined;
  /** Pans de toit qui coupent tout ce qui dépasse, en hauteur absolue. */
  clip: Plane[] | null = null;
  private baked: Baked[] = [];

  bake(owner: string): Baked {
    return [...this.buckets].map(([key, b]) => ({ key, pos: new Float32Array(b.pos), nor: new Float32Array(b.nor), uv: new Float32Array(b.uv), idx: new Uint32Array(b.idx), owner }));
  }

  add(baked: Baked) {
    this.baked.push(baked);
  }

  private bucket(key: string): Bucket {
    let b = this.buckets.get(key);
    if (!b) {
      b = { pos: [], nor: [], uv: [], idx: [], owners: [] };
      this.buckets.set(key, b);
    }
    return b;
  }

  quad(key: string, a: V3, b: V3, c: V3, d: V3, uv: [number, number][]) {
    let pts = [a, b, c, d];
    const n = crossN(a, b, c);
    for (const f of this.clip ?? []) {
      const over = pts.map((v) => f.a * v[0] + f.b * v[2] + f.c - v[1]);
      if (over.every((g) => g >= 0)) continue;
      const src = pts;
      const map = uv;
      pts = [];
      uv = [];
      src.forEach((v, i) => {
        const j = (i + 1) % src.length;
        if (over[i] >= 0) {
          pts.push(v);
          uv.push(map[i]);
        }
        if (over[i] >= 0 === over[j] >= 0) return;
        const k = over[i] / (over[i] - over[j]);
        const mix = (p: number, q: number) => p + (q - p) * k;
        pts.push([mix(v[0], src[j][0]), mix(v[1], src[j][1]), mix(v[2], src[j][2])]);
        uv.push([mix(map[i][0], map[j][0]), mix(map[i][1], map[j][1])]);
      });
    }
    if (pts.length < 3) return;
    const m = this.bucket(key);
    const i = m.pos.length / 3;
    for (const v of pts) {
      m.pos.push(...v);
      m.nor.push(...n);
    }
    for (const t of uv) m.uv.push(...t);
    for (let k = 1; k + 1 < pts.length; k++) {
      m.idx.push(i, i + k, i + k + 1);
      m.owners.push(this.owner);
    }
  }

  /** Surface inclinée posée sur un contour du plan ; la texture suit la pente. */
  slope(key: string, points: Pt[], f: Plane, up = true) {
    const m = this.bucket(key);
    const base = m.pos.length / 3;
    const g = Math.hypot(f.a, f.b);
    const e = g > 1e-6 ? { x: f.a / g, y: f.b / g } : { x: 0, y: 1 };
    const k = Math.hypot(1, g);
    const s = up ? 1 : -1;
    for (const p of points) {
      m.pos.push(p.x, f.a * p.x + f.b * p.y + f.c, p.y);
      m.nor.push((-f.a / k) * s, s / k, (-f.b / k) * s);
      m.uv.push(p.x * e.y - p.y * e.x, (p.x * e.x + p.y * e.y) * k);
    }
    const turn = points.reduce((t, p, i) => {
      const q = points[(i + 1) % points.length];
      return t + p.x * q.y - q.x * p.y;
    }, 0);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(points.map((p) => new THREE.Vector2(p.x, p.y)), [])) {
      if (up === turn > 0) m.idx.push(base + a, base + c, base + b);
      else m.idx.push(base + a, base + b, base + c);
      m.owners.push(this.owner);
    }
  }

  /** Bandes verticales le long d'un contour, entre deux surfaces parallèles ; tournées vers l'extérieur, ou l'intérieur. */
  skirt(key: string, points: Pt[], f: Plane, y0: number, y1: number, outward = true) {
    const turn = points.reduce((t, p, i) => {
      const q = points[(i + 1) % points.length];
      return t + p.x * q.y - q.x * p.y;
    }, 0);
    const pts = turn > 0 === outward ? points : [...points].reverse();
    const at = (p: Pt, y: number): V3 => [p.x, f.a * p.x + f.b * p.y + f.c + y, p.y];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const l = Math.hypot(q.x - p.x, q.y - p.y);
      this.quad(key, at(p, y0), at(p, y1), at(q, y1), at(q, y0), [[0, y0], [0, y1], [l, y1], [l, y0]]);
    });
  }

  /** Boîte orientée : x le long de dir, y vertical, z selon la normale. */
  box(origin: Pt, base: number, dir: Pt, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, f: Faces | string) {
    if (x1 - x0 < 1e-5 || y1 - y0 < 1e-5 || z1 - z0 < 1e-5) return;
    const k: Faces = typeof f === 'string' ? { top: f, bottom: f, front: f, back: f, ends: f } : f;
    const nx = -dir.y;
    const nz = dir.x;
    const p = (x: number, y: number, z: number): V3 => [origin.x + dir.x * x + nx * z, base + y, origin.y + dir.y * x + nz * z];
    if (k.front) this.quad(k.front, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    if (k.back) this.quad(k.back, p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]);
    if (k.top) this.quad(k.top, p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0), [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
    if (k.bottom) this.quad(k.bottom, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    if (k.ends) {
      this.quad(k.ends, p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), [[z1, y0], [z0, y0], [z0, y1], [z1, y1]]);
      this.quad(k.ends, p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]);
    }
  }

  /** Prisme vertical à partir d'un contour de plan (et trous éventuels, ex. piscine dans la parcelle). */
  prism(points: Pt[], y0: number, y1: number, top: string, side: string | null = top, bottom: string | null = null, holes: Pt[][] = []) {
    const signed = (poly: Pt[]) => {
      let area = 0;
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length];
        area += p.x * q.y - q.x * p.y;
      });
      return area;
    };
    const pts = signed(points) > 0 ? points : [...points].reverse();
    const normHoles = holes
      .filter((h) => h.length >= 3)
      .map((h) => (signed(h) < 0 ? h : [...h].reverse()));
    const contour = pts.map((p) => new THREE.Vector2(p.x, p.y));
    const holeContours = normHoles.map((h) => h.map((p) => new THREE.Vector2(p.x, p.y)));
    const tris = THREE.ShapeUtils.triangulateShape(contour, holeContours);
    const allPts = [...pts, ...normHoles.flat()];
    const m = this.bucket(top);
    const base = m.pos.length / 3;
    for (const p of allPts) {
      m.pos.push(p.x, y1, p.y);
      m.nor.push(0, 1, 0);
      m.uv.push(p.x, p.y);
    }
    for (const [a, b, c] of tris) {
      m.idx.push(base + a, base + c, base + b);
      m.owners.push(this.owner);
    }
    if (bottom) {
      const b2 = this.bucket(bottom);
      const start = b2.pos.length / 3;
      for (const p of allPts) {
        b2.pos.push(p.x, y0, p.y);
        b2.nor.push(0, -1, 0);
        b2.uv.push(p.x, p.y);
      }
      for (const [a, b, c] of tris) {
        b2.idx.push(start + a, start + b, start + c);
        b2.owners.push(this.owner);
      }
    }
    if (side && y1 > y0) {
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const l = Math.hypot(q.x - p.x, q.y - p.y);
        this.quad(side, [p.x, y0, p.y], [p.x, y1, p.y], [q.x, y1, q.y], [q.x, y0, q.y], [[0, y0], [0, y1], [l, y1], [l, y0]]);
      });
    }
  }

  /** Masse de feuillage : boule irrégulière, facettes adoucies, toujours identique pour une même graine. */
  blob(key: string, c: V3, r: V3, seed = 1) {
    const m = this.bucket(key);
    const start = m.pos.length / 3;
    const src = BLOB.attributes.position;
    const p: V3[] = [];
    for (let i = 0; i < src.count; i++) {
      const x = src.getX(i);
      const y = src.getY(i);
      const z = src.getZ(i);
      const k = 1 + 0.09 * Math.sin(x * 5.1 + seed * 2.3) * Math.cos(z * 4.7 + seed) + 0.07 * Math.sin(y * 6.3 + x * 3.1 + seed * 1.7);
      p.push([c[0] + x * r[0] * k, c[1] + y * r[1] * k, c[2] + z * r[2] * k]);
    }
    for (let i = 0; i < p.length; i += 3) {
      const n = crossN(p[i], p[i + 1], p[i + 2]);
      for (let j = i; j < i + 3; j++) {
        const s = new THREE.Vector3(src.getX(j) * 0.6 + n[0] * 0.4, src.getY(j) * 0.6 + n[1] * 0.4, src.getZ(j) * 0.6 + n[2] * 0.4).normalize();
        m.pos.push(...p[j]);
        m.nor.push(s.x, s.y, s.z);
        m.uv.push(p[j][0], p[j][1] + p[j][2]);
        m.idx.push(start + j);
      }
      m.owners.push(this.owner);
    }
  }

  triangle(key: string, a: V3, b: V3, c: V3) {
    const m = this.bucket(key);
    const n = crossN(a, b, c);
    const i = m.pos.length / 3;
    for (const v of [a, b, c]) {
      m.pos.push(...v);
      m.nor.push(...n);
      m.uv.push(v[0] + v[2], v[1]);
    }
    m.idx.push(i, i + 1, i + 2);
    m.owners.push(this.owner);
  }

  build(material: (key: string) => THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const groups = new Map<string, Chunk[]>();
    for (const list of this.baked) {
      for (const c of list) {
        const group = groups.get(c.key);
        if (group) group.push(c);
        else groups.set(c.key, [c]);
      }
    }
    for (const key of new Set([...this.buckets.keys(), ...groups.keys()])) {
      const b = this.buckets.get(key) ?? { pos: [], nor: [], uv: [], idx: [], owners: [] };
      const chunks = groups.get(key) ?? [];
      const indices = chunks.reduce((s, c) => s + c.idx.length, b.idx.length);
      if (!indices) continue;
      const floats = chunks.reduce((s, c) => s + c.pos.length, b.pos.length);
      const pos = new Float32Array(floats);
      const nor = new Float32Array(floats);
      const uv = new Float32Array((floats / 3) * 2);
      const idx = new Uint32Array(indices);
      const owners = b.owners.slice();
      pos.set(b.pos);
      nor.set(b.nor);
      uv.set(b.uv);
      idx.set(b.idx);
      let at = b.pos.length;
      let to = b.idx.length;
      for (const c of chunks) {
        pos.set(c.pos, at);
        nor.set(c.nor, at);
        uv.set(c.uv, (at / 3) * 2);
        const first = at / 3;
        for (let i = 0; i < c.idx.length; i++) idx[to + i] = c.idx[i] + first;
        for (let i = 0; i < c.idx.length; i += 3) owners.push(c.owner);
        at += c.pos.length;
        to += c.idx.length;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mat = material(key);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !mat.transparent;
      mesh.receiveShadow = !mat.transparent;
      mesh.userData.owners = owners;
      // La maquette fusionnée est presque toujours à l'écran : la tester coûterait plus que la dessiner.
      mesh.frustumCulled = false;
      g.add(mesh);
    }
    return g;
  }
}

export function roundedRect(x0: number, x1: number, z0: number, z1: number, r: number, seg = 3): Pt[] {
  const R = Math.min(r, (x1 - x0) / 2, (z1 - z0) / 2);
  const out: Pt[] = [];
  const corners: [number, number, number][] = [[x1 - R, z0 + R, -Math.PI / 2], [x1 - R, z1 - R, 0], [x0 + R, z1 - R, Math.PI / 2], [x0 + R, z0 + R, Math.PI]];
  for (const [cx, cz, a] of corners) {
    for (let i = 0; i <= seg; i++) {
      const t = a + (Math.PI / 2) * (i / seg);
      out.push({ x: cx + Math.cos(t) * R, y: cz + Math.sin(t) * R });
    }
  }
  return out;
}

export const circlePts = (cx: number, cz: number, r: number, n = 18): Pt[] =>
  Array.from({ length: n }, (_, i) => ({ x: cx + Math.cos((i / n) * Math.PI * 2) * r, y: cz + Math.sin((i / n) * Math.PI * 2) * r }));
