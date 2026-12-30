import { facades, roomElevations, roomSides, section, type View } from '../model/elevation';
import { bounds } from '../model/geometry';
import type { Phase, Project, Pt, Room } from '../model/types';
import type { DrawStyle } from '../three/scene';
import { FAR_SCALE, PLAN_CSS, PLAN_DEFS, planBounds, planMarkup, SHEET_VARS } from './markup';

/** Planches à l'échelle : une unité du dessin vaut un millimètre de papier. */
export type Paper = 'a4' | 'a3';
export type SheetLook = 'atelier' | 'technique' | 'suisse';
export const PAPERS: Record<Paper, { w: number; h: number }> = { a4: { w: 297, h: 210 }, a3: { w: 420, h: 297 } };
export const SCALES = [20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000];

export interface SheetOptions {
  paper: Paper;
  /** Échelle voulue ; une vue trop grande passe à la suivante qui tient. */
  scale: number | 'auto';
  look: SheetLook;
  draw: DrawStyle;
  plans: Phase[];
  rooms: string[];
  roomsPhase: Phase;
  facades: boolean;
  sections: boolean;
  tr: (s: string) => string;
  date: string;
  /** Image du dessin : la vue, les pixels par mètre, le rendu, la phase. */
  shot: (v: View, ppm: number, draw: DrawStyle, phase: Phase) => string;
}

export interface Sheet {
  title: string;
  scale: number;
  /** Vrai quand l'échelle demandée ne tenait pas sur la feuille. */
  reduced: boolean;
  svg: string;
}

const n = (v: number) => +v.toFixed(3);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const INK = '#1b2127';
const SOFT = '#5d6871';
const BLUE = '#1e3556';
const CLAY = '#c2410c';
const PLASTER = '#f0e8da';

interface TextStyle { size?: number; bold?: boolean; color?: string; anchor?: 'start' | 'middle' | 'end'; turn?: boolean }
const text = (x: number, y: number, s: string, o: TextStyle = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="Hanken Grotesk" font-size="${o.size ?? 2.6}" font-weight="${o.bold ? 'bold' : 'normal'}" fill="${o.color ?? INK}" text-anchor="${o.anchor ?? 'start'}"${o.turn ? ` transform="rotate(-90 ${n(x)} ${n(y)})"` : ''}>${esc(s)}</text>`;
const line = (x1: number, y1: number, x2: number, y2: number, w = 0.18, color = INK) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="${w}"/>`;
const box = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>`;
/** Largeur approchée d'un texte, pour couper ou décaler avant de dessiner. */
const wide = (s: string, size: number) => s.length * size * 0.54;
const fit = (s: string, size: number, max: number) => {
  if (wide(s, size) <= max) return s;
  return `${s.slice(0, Math.max(1, Math.floor(max / (size * 0.54)) - 1)).trimEnd()}…`;
};

const STEP = 5.5;
const DIM = 2.3;
const num = (v: number, unit: 'm' | 'cm') => (unit === 'cm' ? `${Math.round(v * 100)}` : v.toFixed(2).replace('.', ','));

/** Chaîne de cotes ; une cote trop étroite passe de l'autre côté du trait. */
function dimChain(values: number[], at: number, map: (v: number) => number, vertical: boolean, unit: 'm' | 'cm', color: string): string {
  let out = '';
  const pt = (u: number, v: number): [number, number] => (vertical ? [v, u] : [u, v]);
  const seg = (u1: number, v1: number, u2: number, v2: number, w: number) => line(...pt(u1, v1), ...pt(u2, v2), w, color);
  const at0 = map(values[0]);
  const at1 = map(values[values.length - 1]);
  out += seg(at0, at, at1, at, 0.13);
  let low = false;
  values.forEach((v, i) => {
    const u = map(v);
    out += seg(u, at - 1.4, u, at + 1.1, 0.1);
    out += vertical ? line(at - 0.8, u + 0.8, at + 0.8, u - 0.8, 0.28, color) : line(u - 0.8, at + 0.8, u + 0.8, at - 0.8, 0.28, color);
    if (!i) return;
    const label = num(v - values[i - 1], unit);
    const mid = (map(values[i - 1]) + u) / 2;
    low = Math.abs(u - map(values[i - 1])) < wide(label, DIM) + 0.8 && !low;
    out += vertical ? text(low ? at + 2.7 : at - 0.9, mid, label, { size: DIM, color, anchor: 'middle', turn: true }) : text(mid, low ? at + 2.7 : at - 0.9, label, { size: DIM, color, anchor: 'middle' });
  });
  return out;
}

interface Drawing {
  /** Place occupée, cotes et titre compris. */
  w: number;
  h: number;
  body: (x: number, y: number) => string;
}

const accent = (look: SheetLook) => (look === 'suisse' ? CLAY : look === 'atelier' ? BLUE : INK);

function sizeOf(v: View, scale: number) {
  const k = 1000 / scale;
  const left = 5;
  const right = v.heights.length * STEP + 3;
  const bottom = v.below.length * STEP + 8;
  return { k, left, right, bottom, w: left + v.width * k + right, h: 3 + (v.y1 - v.y0) * k + bottom };
}

function viewDrawing(v: View, scale: number, o: SheetOptions, unit: 'm' | 'cm', image: string): Drawing {
  const { k, left, w, h } = sizeOf(v, scale);
  const W = v.width * k;
  const H = (v.y1 - v.y0) * k;
  return {
    w,
    h,
    body: (x0, y0) => {
      const [x, y] = [x0 + left, y0 + 3];
      const px = (u: number) => x + u * k;
      const py = (u: number) => y + (v.y1 - u) * k;
      const pts = (list: Pt[]) => list.map((q) => `${n(px(q.x))},${n(py(q.y))}`).join(' ');
      const color = accent(o.look);
      let out = '';
      if (v.outline.length) out += `<polygon points="${pts(v.outline)}" fill="${o.draw === 'line' ? '#ffffff' : '#fbf9f5'}"/>`;
      out += `<image x="${n(x)}" y="${n(y)}" width="${n(W)}" height="${n(H)}" preserveAspectRatio="none" href="${image}"/>`;
      if (v.outline.length) out += `<polygon points="${pts(v.outline)}" fill="none" stroke="${INK}" stroke-width=".35" stroke-linejoin="round"/>`;
      for (const c of v.cut) out += `<polygon points="${pts(c)}" fill="${o.look === 'atelier' ? BLUE : INK}"/>`;
      const ground = v.kind === 'section' ? 0 : v.y0;
      const over = v.kind === 'wall' ? 0 : 4;
      out += line(px(0) - over, py(ground), px(v.width) + over, py(ground), 0.6);
      v.below.forEach((c, i) => (out += dimChain(c, y + H + (i + 1) * STEP - 1, px, false, unit, color)));
      v.heights.forEach((c, i) => (out += dimChain(c, x + W + (i + 1) * STEP - 1, py, true, unit, color)));
      const ty = y + H + v.below.length * STEP + 5.5;
      const [name, mark] = v.kind === 'wall' ? [`${o.tr('Mur')} ${v.mark}`, true] : [v.title, false];
      if (mark) out += `<circle cx="${n(x + 2.6)}" cy="${n(ty - 1.1)}" r="2.6" fill="${color}"/>${text(x + 2.6, ty - 0.05, v.mark, { size: 3, bold: true, color: '#ffffff', anchor: 'middle' })}`;
      out += text(x + (mark ? 7 : 0), ty, name, { size: 3.2, bold: true });
      out += text(x + (mark ? 7 : 0) + wide(name, 3.2) + 3, ty, `1:${scale}`, { size: 2.6, color: SOFT });
      return out;
    },
  };
}

function planDrawing(p: Project, level: string, phase: Phase, scale: number, o: SheetOptions): Drawing {
  const b = planBounds(p, level, phase);
  const m = 0.9;
  const k = 1000 / scale;
  const [w, h] = [(b.w + 2 * m) * k, (b.h + 2 * m) * k];
  // 1 px d'écran vaut 0,2 mm de papier : textes et traits gardent la même taille à toute échelle.
  const px = 5 * k;
  return {
    w,
    h,
    body: (x, y) =>
      `<svg x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" viewBox="${n(b.minX - m)} ${n(b.minY - m)} ${n(b.w + 2 * m)} ${n(b.h + 2 * m)}" class="pl${px < FAR_SCALE ? ' far' : ''}" data-k="${n(px)}" style="--k:${n(px)};${SHEET_VARS}">${PLAN_DEFS}${planMarkup(p, level, phase, { tr: o.tr, dims: true, labels: true, furniture: true, electrical: false })}</svg>`,
  };
}

/** Nord : la flèche tourne comme le plan. */
const northArrow = (cx: number, cy: number, r: number, deg: number, color: string) =>
  `<g transform="rotate(${n(deg)} ${n(cx)} ${n(cy)})"><circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="none" stroke="${color}" stroke-width=".2"/><polygon points="${n(cx)},${n(cy - r)} ${n(cx + r * 0.42)},${n(cy + r * 0.62)} ${n(cx)},${n(cy + r * 0.3)}" fill="${color}"/><polygon points="${n(cx)},${n(cy - r)} ${n(cx - r * 0.42)},${n(cy + r * 0.62)} ${n(cx)},${n(cy + r * 0.3)}" fill="none" stroke="${color}" stroke-width=".2"/>${text(cx, cy - r - 0.8, 'N', { size: 2.4, bold: true, color, anchor: 'middle' })}</g>`;

function scaleBar(x: number, y: number, scale: number, color: string, max = 45): string {
  const unit = [0.5, 1, 2, 5, 10, 20].filter((u) => (u * 4 * 1000) / scale <= max).pop() ?? 0.25;
  const w = (unit * 1000) / scale;
  let out = '';
  for (let i = 0; i < 4; i++) out += `<rect x="${n(x + i * w)}" y="${n(y)}" width="${n(w)}" height="1.3" fill="${i % 2 ? '#ffffff' : color}" stroke="${color}" stroke-width=".15"/>`;
  for (const i of [0, 2, 4]) out += text(x + i * w, y - 0.8, `${String(unit * i).replace('.', ',')}${i === 4 ? ' m' : ''}`, { size: 2.1, color, anchor: 'middle' });
  return out;
}

/** Petit plan de la pièce avec la lettre de chaque mur. */
function keyPlan(r: Room, x: number, y: number, w: number, h: number, color: string): string {
  const b = bounds(r.points);
  const k = Math.min((w - 9) / b.w, (h - 9.5) / b.h);
  const at = (q: Pt) => ({ x: x + w / 2 + (q.x - b.minX - b.w / 2) * k, y: y + h / 2 + (q.y - b.minY - b.h / 2) * k });
  let out = `<polygon points="${r.points.map(at).map((q) => `${n(q.x)},${n(q.y)}`).join(' ')}" fill="${PLASTER}" stroke="${color}" stroke-width=".4"/>`;
  roomSides(r).forEach((e, i) => {
    const [a, c] = [at(e.a), at(e.b)];
    const len = Math.hypot(c.x - a.x, c.y - a.y) || 1;
    out += text((a.x + c.x) / 2 + ((c.y - a.y) / len) * 2.4, (a.y + c.y) / 2 - ((c.x - a.x) / len) * 2.4 + 0.9, String.fromCharCode(65 + (i % 26)), { size: 2.6, bold: true, color, anchor: 'middle' });
  });
  return out;
}

interface Plate { title: string; phase: Phase; scale: number; reduced: boolean; plan: boolean; room?: Room; drawings: Drawing[] }

/** Zone de dessin laissée par le cartouche. */
export function drawArea(paper: Paper, look: SheetLook) {
  const { w, h } = PAPERS[paper];
  if (look === 'technique') return { x: 11, y: 11, w: w - 22 - 50, h: h - 22 };
  if (look === 'suisse') return { x: 12, y: 27, w: w - 24, h: h - 27 - 13 };
  return { x: 10, y: 8, w: w - 20, h: h - 16 - 21 };
}

const PHASE_NAME: Record<Phase, string> = { before: 'Avant travaux', site: 'Chantier', after: 'Après travaux' };

function frame(p: Project, s: Plate, no: string, o: SheetOptions): string {
  const { w, h } = PAPERS[o.paper];
  const t = o.tr;
  const phase = t(PHASE_NAME[s.phase]);
  const dims = p.dimUnit === 'cm' ? t('Cotes en cm') : t('Cotes en m');
  const color = accent(o.look);
  const legend = (x: number, y: number, vertical: boolean) => {
    if (!s.plan || s.phase !== 'site') return '';
    return ([['Existant', '#1f272e'], ['À créer', '#157a55'], ['À démolir', '#c4322b']] as const)
      .map(([label, c], i) => (vertical ? box(x, y + i * 4.2 - 2, 4, 2, c) + text(x + 5.5, y + i * 4.2, t(label), { size: 2.4 }) : box(x + i * 21, y - 2, 4, 2, c) + text(x + i * 21 + 5.5, y, t(label), { size: 2.4 }))).join('');
  };
  let out = '';
  if (o.look === 'technique') {
    const x = w - 11 - 48;
    const row = (y: number, label: string, value: string, size = 3.4) => line(x, y, w - 8, y, 0.18) + text(x + 3, y + 4, label, { size: 2.1, color: SOFT }) + text(x + 3, y + 4 + size + 1, fit(value, size, 44), { size, bold: true });
    out += `<rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="${INK}" stroke-width=".5"/>` + line(x, 8, x, h - 8, 0.35);
    out += s.room ? keyPlan(s.room, x + 3, 12, 45, 45, INK) : s.plan ? northArrow(x + 25.5, 34, 10, p.north, INK) : '';
    out += legend(x + 3, 70, true);
    const y = h - 8 - 90;
    out += row(y, t('Projet'), p.name) + row(y + 15, t('Planche'), s.title) + row(y + 30, t('État'), phase) + row(y + 45, t('Date'), o.date);
    out += line(x, y + 60, w - 8, y + 60, 0.18) + scaleBar(x + 5, y + 67, s.scale, INK, 36) + text(x + 3, y + 73, dims, { size: 2.1, color: SOFT });
    out += line(x, y + 75, w - 8, y + 75, 0.35) + line(x + 25.5, y + 75, x + 25.5, h - 8, 0.18) + text(x + 3, y + 79, t('Échelle'), { size: 2.1, color: SOFT }) + text(x + 3, y + 86.5, `1:${s.scale}`, { size: 5.4, bold: true }) + text(x + 28.5, y + 79, t('Planche'), { size: 2.1, color: SOFT }) + text(x + 28.5, y + 86.5, no, { size: 5.4, bold: true });
    return out;
  }
  if (o.look === 'suisse') {
    out += text(12, 18, fit(s.title, 8.5, w - 130), { size: 8.5, bold: true, color: BLUE }) + box(12, 22, 24, 1, CLAY);
    out += text(w - 12, 18, no, { size: 8.5, bold: true, color: CLAY, anchor: 'end' });
    out += text(w - 34, 13, `${t('Échelle')} 1:${s.scale}`, { size: 3, bold: true, color: BLUE, anchor: 'end' }) + text(w - 34, 18, phase, { size: 3, color: SOFT, anchor: 'end' });
    out += line(12, h - 11.5, w - 12, h - 11.5, 0.18, BLUE) + text(12, h - 6.5, fit(p.name, 3, 90), { size: 3, bold: true, color: BLUE }) + text(110, h - 6.5, o.date, { size: 2.6, color: SOFT }) + text(145, h - 6.5, dims, { size: 2.6, color: SOFT });
    out += legend(180, h - 6.5, false) + scaleBar(w - 62, h - 7, s.scale, BLUE, 40);
    if (s.plan) out += northArrow(w - 18, 40, 5, p.north, CLAY);
    if (s.room) out += keyPlan(s.room, w - 112, 1.5, 30, 24, CLAY);
    return out;
  }
  const y = h - 8 - 20;
  const mid = w - 10 - 118;
  out += box(10, y, w - 20, 20, PLASTER) + box(10, y, 26, 20, BLUE) + text(23, y + 13.2, no, { size: 9, bold: true, color: '#ffffff', anchor: 'middle' });
  out += text(41, y + 8.6, fit(s.title, 5.2, mid - 45), { size: 5.2, bold: true, color: BLUE }) + text(41, y + 14.8, fit(`${p.name}  ·  ${phase}`, 3, mid - 45), { size: 3, color: INK });
  out += line(mid, y + 4, mid, y + 16, 0.2, BLUE) + text(mid + 5, y + 7.4, t('Échelle'), { size: 2.2, color: SOFT }) + text(mid + 5, y + 14.6, `1:${s.scale}`, { size: 6, bold: true, color: CLAY });
  out += scaleBar(mid + 32, y + 8.4, s.scale, BLUE, 38) + text(mid + 32, y + 15, `${o.date}  ·  ${dims}`, { size: 2.3, color: SOFT });
  out += s.room ? keyPlan(s.room, w - 10 - 34, y - 0.5, 32, 21, color) : s.plan ? northArrow(w - 10 - 14, y + 11.2, 5.6, p.north, BLUE) : '';
  return out + legend(41, y + 18.4, false);
}

/** Range des vues par lignes ; rend null si l'une déborde. */
function pack(sizes: { w: number; h: number }[], W: number, H: number): number[][][] | null {
  const pages: number[][][] = [];
  let rows: number[][] = [];
  let row: number[] = [];
  let used = 0;
  let x = 0;
  let tall = 0;
  const flushRow = () => {
    if (!row.length) return;
    if (rows.length && used + tall > H) {
      pages.push(rows);
      rows = [];
      used = 0;
    }
    rows.push(row);
    used += tall + 1;
    row = [];
    x = tall = 0;
  };
  for (const [i, s] of sizes.entries()) {
    if (s.w > W || s.h > H) return null;
    if (row.length && x + s.w > W) flushRow();
    row.push(i);
    x += s.w + 6;
    tall = Math.max(tall, s.h);
  }
  flushRow();
  if (rows.length) pages.push(rows);
  return pages;
}

function choose(size: (scale: number) => { w: number; h: number }[], area: { w: number; h: number }, wanted: number | 'auto', from: number) {
  const list = wanted === 'auto' ? SCALES.filter((s) => s >= from) : SCALES.filter((s) => s >= wanted);
  const tried = list.map((scale) => ({ scale, pages: pack(size(scale), area.w, area.h) })).filter((r) => r.pages);
  // En automatique, garder les vues d'un même sujet ensemble tant que l'échelle reste lisible.
  const best = wanted === 'auto' ? (tried.find((r) => r.pages!.length === 1 && r.scale <= Math.max(50, tried[0].scale)) ?? tried[0]) : tried[0];
  return best ? { scale: best.scale, pages: best.pages!, reduced: wanted !== 'auto' && best.scale !== wanted } : null;
}

function place(area: { x: number; y: number; w: number; h: number }, rows: Drawing[][]): string {
  const tall = rows.map((r) => Math.max(...r.map((d) => d.h)));
  const gapY = Math.min(14, (area.h - tall.reduce((s, h) => s + h, 0)) / (rows.length + 1));
  let y = area.y + (area.h - tall.reduce((s, h) => s + h, 0) - gapY * (rows.length - 1)) / 2;
  let out = '';
  rows.forEach((r, i) => {
    const sum = r.reduce((s, d) => s + d.w, 0);
    const gap = Math.min(24, (area.w - sum) / (r.length + 1));
    let x = area.x + (area.w - sum - gap * (r.length - 1)) / 2;
    for (const d of r) {
      out += d.body(x, y);
      x += d.w + gap;
    }
    y += tall[i] + gapY;
  });
  return out;
}

/** Toutes les planches demandées, dans l'ordre du dossier. */
export function buildSheets(p: Project, o: SheetOptions): Sheet[] {
  const area = drawArea(o.paper, o.look);
  const plates: (Plate & { rows: Drawing[][] })[] = [];
  const several = p.levels.length > 1;
  for (const phase of o.plans)
    for (const l of p.levels) {
      const b = planBounds(p, l.id, phase);
      const got = choose((s) => [{ w: ((b.w + 1.8) * 1000) / s, h: ((b.h + 1.8) * 1000) / s }], area, o.scale, 50);
      if (!got) continue;
      const d = planDrawing(p, l.id, phase, got.scale, o);
      plates.push({ title: several ? `${o.tr('Plan')} · ${l.name}` : o.tr('Plan'), phase, scale: got.scale, reduced: got.reduced, plan: true, drawings: [d], rows: [[d]] });
    }
  const views = (title: string, list: View[], phase: Phase, from: number, room?: Room) => {
    if (!list.length) return;
    const got = choose((s) => list.map((v) => sizeOf(v, s)), area, o.scale, from);
    if (!got) return;
    // 250 points par pouce : net à l'impression sans alourdir le fichier.
    const ppm = (1000 / got.scale / 25.4) * 250;
    got.pages.forEach((page, i) => {
      const rows = page.map((row) => row.map((j) => viewDrawing(list[j], got.scale, o, p.dimUnit, o.shot(list[j], ppm, o.draw, phase))));
      plates.push({ title: got.pages.length > 1 ? `${title} (${i + 1}/${got.pages.length})` : title, phase, scale: got.scale, reduced: got.reduced, plan: false, room, drawings: rows.flat(), rows });
    });
  };
  for (const id of o.rooms) {
    const r = p.rooms.find((x) => x.id === id);
    if (r) views(`${o.tr('Élévations')} · ${r.name}`, roomElevations(p, r, o.roomsPhase), o.roomsPhase, 20, r);
  }
  if (o.facades) views(o.tr('Façades'), facades(p, o.roomsPhase).map((v) => ({ ...v, title: o.tr(v.title) })), o.roomsPhase, 50);
  if (o.sections) views(o.tr('Coupes'), (['x', 'y'] as const).map((a) => section(p, a, null, o.roomsPhase)).filter((v): v is View => !!v).map((v) => ({ ...v, title: `${o.tr('Coupe')} ${v.mark}–${v.mark}` })), o.roomsPhase, 50);
  const { w, h } = PAPERS[o.paper];
  return plates.map((s, i) => {
    const no = String(i + 1).padStart(2, '0');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm">${box(0, 0, w, h, '#ffffff')}${place(area, s.rows)}${frame(p, s, no, o)}</svg>`;
    return { title: s.title, scale: s.scale, reduced: s.reduced, svg };
  });
}

const COPIED = ['fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity'] as const;

/** Recopie les styles calculés en attributs : la page affichée et le PDF viennent du même dessin. */
export function bakeSheet(svg: string, host: HTMLElement, id: string): string {
  host.innerHTML = svg;
  const style = document.createElement('style');
  style.textContent = PLAN_CSS;
  host.prepend(style);
  const root = host.querySelector('svg')!;
  for (const plan of root.querySelectorAll<SVGSVGElement>('svg.pl')) {
    const k = Number(plan.dataset.k);
    for (const el of [...plan.querySelectorAll<SVGElement>('*')]) {
      if (['defs', 'pattern', 'title'].includes(el.tagName)) continue;
      const c = getComputedStyle(el);
      if (c.display === 'none') {
        el.dataset.drop = '1';
        continue;
      }
      const set: Record<string, string> = {};
      for (const key of COPIED) set[key] = c.getPropertyValue(key).replaceAll('"', '');
      set['stroke-width'] = String(n5(parseFloat(c.strokeWidth) / k));
      if (c.strokeDasharray !== 'none') set['stroke-dasharray'] = c.strokeDasharray.split(/[ ,]+/).map((v) => n5(parseFloat(v) / k)).join(' ');
      if (el.tagName === 'circle') set.r = String(n5(parseFloat(c.getPropertyValue('r'))));
      if (el.tagName === 'text') {
        const size = parseFloat(c.fontSize);
        const move = c.transform !== 'none' && !el.hasAttribute('transform') ? new DOMMatrix(c.transform).m42 : 0;
        const lift = c.dominantBaseline === 'central' ? size * 0.35 : 0;
        Object.assign(set, { 'font-family': 'Hanken Grotesk', 'font-size': String(n5(size)), 'font-weight': Number(c.fontWeight) >= 550 ? 'bold' : 'normal', 'text-anchor': c.textAnchor, y: String(n5(Number(el.getAttribute('y') ?? 0) + move + lift)) });
      }
      el.dataset.set = JSON.stringify(set);
    }
    for (const el of [...plan.querySelectorAll<SVGElement>('*')]) {
      if (el.dataset.drop) {
        el.remove();
        continue;
      }
      if (!el.dataset.set) continue;
      const set = JSON.parse(el.dataset.set) as Record<string, string>;
      el.removeAttribute('data-set');
      el.removeAttribute('style');
      el.removeAttribute('class');
      for (const [key, v] of Object.entries(set)) el.setAttribute(key, v);
      if (el.tagName === 'text' && set.stroke !== 'none') {
        // Contour blanc sous le texte : une copie dessous, lisible par tout lecteur PDF.
        const halo = el.cloneNode(true) as SVGElement;
        halo.setAttribute('fill', set.stroke);
        el.before(halo);
        el.setAttribute('stroke', 'none');
      }
    }
    plan.removeAttribute('style');
    plan.removeAttribute('class');
    plan.removeAttribute('data-k');
  }
  const out = new XMLSerializer().serializeToString(root).replace(/(id="|url\((?:&quot;|")?#)pl-/g, `$1${id}-`);
  host.replaceChildren();
  return out;
}
const n5 = (v: number) => +v.toFixed(5);

/** PDF vectoriel : une feuille par planche, à l'échelle exacte. */
export async function sheetsPdf(sheets: { svg: string }[], paper: Paper, title: string): Promise<Uint8Array> {
  const [{ jsPDF }, { svg2pdf }, regular, bold] = await Promise.all([import('jspdf'), import('svg2pdf.js'), import('../../assets/fonts/HankenGrotesk-Regular.ttf?inline'), import('../../assets/fonts/HankenGrotesk-Bold.ttf?inline')]);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: paper, compress: true });
  pdf.setProperties({ title, creator: 'RenovaPlan' });
  for (const [file, data, style] of [['HG-Regular.ttf', regular.default, 'normal'], ['HG-Bold.ttf', bold.default, 'bold']] as const) {
    pdf.addFileToVFS(file, data.slice(data.indexOf(',') + 1));
    pdf.addFont(file, 'Hanken Grotesk', style);
  }
  const { w, h } = PAPERS[paper];
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden';
  document.body.append(host);
  try {
    for (const [i, s] of sheets.entries()) {
      if (i) pdf.addPage(paper, 'landscape');
      host.innerHTML = s.svg;
      await svg2pdf(host.querySelector('svg')!, pdf, { x: 0, y: 0, width: w, height: h });
    }
  } finally {
    host.remove();
  }
  return new Uint8Array(pdf.output('arraybuffer'));
}
