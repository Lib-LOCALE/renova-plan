import { isElectrical } from '../model/catalog';
import { add, bounds, centroid, dist, endExtension, mul, polygonArea, solidSpans, wallDir, wallLength, wallNormal, wallOpenings, wallPolygon } from '../model/geometry';
import { fmtArea, fmtLen } from '../model/estimate';
import type { Phase, Project, Pt, Status } from '../model/types';
import { visibleIn } from '../model/types';
import { dimPoints, levelWalls } from '../plan/hit';
import { drawnItem, openingMarkup, planBounds } from '../plan/markup';
import { stairSymbol } from '../plan/symbols';

/** Calques : nom et couleur AutoCAD (7 = noir ou blanc, 1 = rouge, 3 = vert, 8 = gris…). */
const LAYERS = {
  'MURS EXISTANTS': 7,
  'MURS A DEMOLIR': 1,
  'MURS NEUFS': 3,
  OUVERTURES: 4,
  PIECES: 8,
  ESCALIERS: 6,
  MOBILIER: 9,
  ELECTRICITE: 30,
  TERRAIN: 94,
  COTES: 5,
  TEXTES: 7,
} as const;
type Layer = keyof typeof LAYERS;

/** Texte DXF : une ligne pour le code, une pour la valeur. */
class Sheet {
  out: string[] = [];
  /** Décalage du niveau en cours, pour poser les étages côte à côte. */
  shift = 0;
  put(...pairs: (string | number)[]) {
    this.out.push(...pairs.map((v) => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(4)) : v)));
  }
  private xy(p: Pt, code = 10) {
    this.put(code, +(p.x + this.shift).toFixed(4) || 0, code + 10, +(-p.y).toFixed(4) || 0, code + 20, 0);
  }
  poly(layer: Layer, pts: Pt[], closed: boolean) {
    const list = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 1e-5);
    if (closed && list.length > 2 && dist(list[0], list[list.length - 1]) < 1e-5) list.pop();
    if (list.length < 2) return;
    this.put(0, 'POLYLINE', 8, layer, 66, 1, 10, 0, 20, 0, 30, 0, 70, closed && list.length > 2 ? 1 : 0);
    for (const p of list) {
      this.put(0, 'VERTEX', 8, layer);
      this.xy(p);
    }
    this.put(0, 'SEQEND', 8, layer);
  }
  text(layer: Layer, p: Pt, value: string, height: number, deg = 0) {
    // Un retour à la ligne couperait le fichier en deux.
    this.put(0, 'TEXT', 8, layer);
    this.xy(p);
    this.put(40, height, 1, value.replace(/\s+/g, ' ').trim(), 50, -deg || 0, 72, 1, 73, 2);
    this.xy(p, 11);
  }
}

type M = [number, number, number, number, number, number];
const IDENTITY: M = [1, 0, 0, 1, 0, 0];
const times = (m: M, k: M): M => [m[0] * k[0] + m[2] * k[1], m[1] * k[0] + m[3] * k[1], m[0] * k[2] + m[2] * k[3], m[1] * k[2] + m[3] * k[3], m[0] * k[4] + m[2] * k[5] + m[4], m[1] * k[4] + m[3] * k[5] + m[5]];
const numbers = (s: string) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);

function matrix(text = ''): M {
  let m = IDENTITY;
  for (const [, op, args] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = numbers(args);
    if (op === 'translate') m = times(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    else if (op === 'scale') m = times(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (op === 'rotate') {
      const r = (v[0] * Math.PI) / 180;
      const [c, s] = [Math.cos(r), Math.sin(r)];
      const [x, y] = [v[1] ?? 0, v[2] ?? 0];
      m = times(m, [c, s, -s, c, x - x * c + y * s, y - x * s - y * c]);
    }
  }
  return m;
}

const STEPS = 24;
const ring = (cx: number, cy: number, rx: number, ry: number): Pt[] => Array.from({ length: STEPS }, (_, i) => ({ x: cx + Math.cos((i / STEPS) * Math.PI * 2) * rx, y: cy + Math.sin((i / STEPS) * Math.PI * 2) * ry }));

/** Arc SVG découpé en segments (passage de la forme « deux bouts » à la forme « centre »). */
function arc(a: Pt, b: Pt, rx: number, ry: number, large: boolean, sweep: boolean): Pt[] {
  if (!rx || !ry) return [b];
  const u = { x: (a.x - b.x) / 2 / rx, y: (a.y - b.y) / 2 / ry };
  const l = u.x * u.x + u.y * u.y;
  if (l < 1e-12) return [];
  if (l > 1) {
    rx *= Math.sqrt(l);
    ry *= Math.sqrt(l);
    u.x /= Math.sqrt(l);
    u.y /= Math.sqrt(l);
  }
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / Math.min(1, l) - 1));
  const c = { x: (a.x + b.x) / 2 + k * rx * u.y, y: (a.y + b.y) / 2 - k * ry * u.x };
  const from = Math.atan2((a.y - c.y) / ry, (a.x - c.x) / rx);
  let sweepBy = Math.atan2((b.y - c.y) / ry, (b.x - c.x) / rx) - from;
  if (sweep && sweepBy < 0) sweepBy += Math.PI * 2;
  if (!sweep && sweepBy > 0) sweepBy -= Math.PI * 2;
  const count = Math.max(2, Math.ceil(Math.abs(sweepBy) / (Math.PI / 12)));
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? b : { x: c.x + rx * Math.cos(from + (sweepBy * (i + 1)) / count), y: c.y + ry * Math.sin(from + (sweepBy * (i + 1)) / count) }));
}

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7, Z: 0 };
/** Chemin SVG en lignes brisées. */
export function pathLines(d: string): { pts: Pt[]; closed: boolean }[] {
  const out: { pts: Pt[]; closed: boolean }[] = [];
  let at = { x: 0, y: 0 };
  let start = at;
  let cur: { pts: Pt[]; closed: boolean } | null = null;
  const go = (...pts: Pt[]) => {
    if (!cur) out.push((cur = { pts: [at], closed: false }));
    cur.pts.push(...pts);
    at = pts[pts.length - 1] ?? at;
  };
  for (const [, cmd, body] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*(?:e-?\d[^a-zA-Z]*)*)/g)) {
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const size = ARGS[up];
    if (size === undefined) continue;
    if (up === 'Z') {
      if (cur) (cur as { closed: boolean }).closed = true;
      cur = null;
      at = start;
      continue;
    }
    const v = numbers(body);
    for (let i = 0; i + size <= v.length; i += size) {
      const o = rel ? at : { x: 0, y: 0 };
      const pt = (k: number): Pt => ({ x: v[i + k] + o.x, y: v[i + k + 1] + o.y });
      if (up === 'M' && i === 0) {
        at = start = pt(0);
        cur = null;
      } else if (up === 'M' || up === 'L') go(pt(0));
      else if (up === 'H') go({ x: v[i] + o.x, y: at.y });
      else if (up === 'V') go({ x: at.x, y: v[i] + o.y });
      else if (up === 'A') go(...arc(at, pt(5), v[i], v[i + 1], v[i + 3] === 1, v[i + 4] === 1));
      else {
        const p = [at, ...(up === 'C' ? [pt(0), pt(2), pt(4)] : [pt(0), pt(2)])];
        go(...Array.from({ length: 10 }, (_, s) => {
          let q = p;
          while (q.length > 1) q = q.slice(1).map((e, k) => ({ x: q[k].x + ((e.x - q[k].x) * (s + 1)) / 10, y: q[k].y + ((e.y - q[k].y) * (s + 1)) / 10 }));
          return q[0];
        }));
      }
    }
  }
  return out;
}

/** Reprend le dessin d'un symbole du plan : mêmes formes à l'écran et dans le DXF. */
function trace(sheet: Sheet, layer: Layer, markup: string, start: M = IDENTITY) {
  const stack: M[] = [start];
  for (const [, close, tag, body, self, text] of markup.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>([^<]*)/g)) {
    if (close) {
      if (tag === 'g') stack.pop();
      continue;
    }
    const at = (k: string) => body.match(new RegExp(`\\s${k}="([^"]*)"`))?.[1];
    const num = (k: string) => +(at(k) ?? 0);
    const m = times(stack[stack.length - 1], matrix(at('transform')));
    const map = (p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });
    const poly = (pts: Pt[], closed: boolean) => sheet.poly(layer, pts.map(map), closed);
    if (tag === 'g') {
      if (!self) stack.push(m);
    } else if (tag === 'rect') {
      const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(num);
      poly([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], true);
    } else if (tag === 'circle') poly(ring(num('cx'), num('cy'), num('r'), num('r')), true);
    else if (tag === 'ellipse') poly(ring(num('cx'), num('cy'), num('rx'), num('ry')), true);
    else if (tag === 'line') poly([{ x: num('x1'), y: num('y1') }, { x: num('x2'), y: num('y2') }], false);
    else if (tag === 'polygon' || tag === 'polyline') {
      const v = numbers(at('points') ?? '');
      poly(Array.from({ length: v.length >> 1 }, (_, i) => ({ x: v[i * 2], y: v[i * 2 + 1] })), tag === 'polygon');
    } else if (tag === 'path') for (const l of pathLines(at('d') ?? '')) poly(l.pts, l.closed);
    else if (tag === 'text' && text.trim()) sheet.text(layer, map({ x: num('x'), y: num('y') }), text, 0.1);
  }
}

export interface DxfOptions {
  phase: Phase;
  dims?: boolean;
  furniture?: boolean;
  electrical?: boolean;
  tr?: (s: string) => string;
}

/** Plan de tous les niveaux, côte à côte, en mètres : DXF R12, lu par tous les logiciels de dessin. */
export function projectDxf(p: Project, o: DxfOptions): string {
  const tr = o.tr ?? ((s: string) => s);
  const s = new Sheet();
  const site = o.phase === 'site';
  const wallLayer = (st: Status): Layer => (st === 'demolish' ? 'MURS A DEMOLIR' : st === 'new' ? 'MURS NEUFS' : 'MURS EXISTANTS');
  let right = 0;
  for (const [i, level] of p.levels.entries()) {
    const box = planBounds(p, level.id, o.phase);
    s.shift = i ? right + 4 - box.minX : 0;
    right = box.maxX + s.shift;
    const walls = levelWalls(p, level.id, o.phase);
    const pts = walls.flatMap((w) => [w.a, w.b]);
    const b = pts.length ? bounds(pts) : box;
    const center = { x: b.minX + b.w / 2, y: b.minY + b.h / 2 };
    s.text('TEXTES', { x: box.minX + box.w / 2, y: box.maxY + 1.4 }, tr(level.name), 0.3);
    if (!i) {
      if (p.plot) s.poly('TERRAIN', p.plot.points, true);
      for (const z of p.zones) {
        if (!visibleIn(z.status, o.phase)) continue;
        s.poly('TERRAIN', z.points, true);
        s.text('TERRAIN', centroid(z.points), tr(z.name), 0.18);
      }
    }
    for (const r of p.rooms) {
      if (r.level !== level.id || !visibleIn(r.status, o.phase)) continue;
      s.poly('PIECES', r.points, true);
      const c = centroid(r.points);
      s.text('TEXTES', { x: c.x, y: c.y - 0.13 }, tr(r.name), 0.2);
      s.text('TEXTES', { x: c.x, y: c.y + 0.17 }, fmtArea(polygonArea(r.points)), 0.14);
    }
    for (const w of walls) {
      const len = wallLength(w);
      const ops = wallOpenings(p, w.id, o.phase);
      const [extA, extB] = [endExtension(w.a, w, walls), endExtension(w.b, w, walls)];
      for (const [from, to] of solidSpans(len, ops)) s.poly(wallLayer(w.status), wallPolygon(w, from, to, from < 1e-3 ? extA : 0, to > len - 1e-3 ? extB : 0), true);
      for (const op of ops) trace(s, 'OUVERTURES', openingMarkup(op, w, center, site));
    }
    for (const st of p.stairs) {
      if (st.level !== level.id || st.view === '3d' || !visibleIn(st.status, o.phase)) continue;
      trace(s, 'ESCALIERS', stairSymbol(st.w, st.d, st.shape, st.steps, st.flip), matrix(`translate(${st.x} ${st.y}) rotate(${st.rotation})`));
    }
    for (const it of p.items) {
      const elec = isElectrical(it.kind);
      if (it.level !== level.id || !visibleIn(it.status, o.phase) || (elec ? o.electrical === false : o.furniture === false)) continue;
      trace(s, elec ? 'ELECTRICITE' : 'MOBILIER', drawnItem(p, it), matrix(`translate(${it.x} ${it.y}) rotate(${it.rotation})`));
    }
    if (o.dims !== false) {
      for (const d of p.dims) {
        if (d.level !== level.id || (d.only && !site && d.only !== o.phase)) continue;
        const { a, b: e } = dimPoints(d);
        s.poly('COTES', [a, e], false);
        s.poly('COTES', [d.a, a], false);
        s.poly('COTES', [d.b, e], false);
        const dir = wallDir({ a, b: e });
        let deg = (Math.atan2(dir.y, dir.x) * 180) / Math.PI;
        if (deg > 90 || deg <= -90) deg += 180;
        const nrm = wallNormal({ a, b: e });
        // Le texte se lit au-dessus de sa ligne.
        const side = nrm.y > 0 || (nrm.y === 0 && nrm.x > 0) ? -0.12 : 0.12;
        s.text('COTES', add({ x: (a.x + e.x) / 2, y: (a.y + e.y) / 2 }, mul(nrm, side)), d.label ?? fmtLen(dist(d.a, d.b), p.dimUnit), 0.13, deg);
      }
    }
    for (const note of p.notes) if (note.level === level.id) s.text('TEXTES', note, note.text, 0.16);
  }
  const head = new Sheet();
  head.put(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1252', 9, '$INSUNITS', 70, 6, 9, '$MEASUREMENT', 70, 1, 0, 'ENDSEC');
  head.put(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0, 0, 'ENDTAB');
  const layers = Object.entries(LAYERS);
  head.put(0, 'TABLE', 2, 'LAYER', 70, layers.length + 1, 0, 'LAYER', 2, '0', 70, 0, 62, 7, 6, 'CONTINUOUS');
  for (const [name, color] of layers) head.put(0, 'LAYER', 2, name, 70, 0, 62, color, 6, 'CONTINUOUS');
  head.put(0, 'ENDTAB', 0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'STANDARD', 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 0.2, 3, 'arial.ttf', 4, '', 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  return [...head.out, ...s.out, '0', 'ENDSEC', '0', 'EOF', ''].join('\r\n');
}

/** Ces logiciels lisent les accents en Windows-1252 : on écrit donc un octet par lettre. */
const CP1252: Record<string, number> = { '€': 0x80, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '…': 0x85, 'œ': 0x9c, 'Œ': 0x8c, '\u202f': 0xa0 };
export const cp1252 = (text: string) => Uint8Array.from(text, (c) => CP1252[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63));
