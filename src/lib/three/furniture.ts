import { itemElevation, shapeOf } from '../model/catalog';
import { rotatePoint } from '../model/geometry';
import type { Item, Pt } from '../model/types';
import { buildElecItem } from './furniture-elec';
import { buildGardenItem } from './furniture-garden';
import { buildIkeaItem } from './furniture-ikea';
import { buildMoreItem } from './furniture-more';
import { buildRoomItem } from './furniture-rooms';
import { circlePts, type Mesher, roundedRect } from './mesher';

const paint = (c: string) => `paint:${c}`;
const WOOD = '#a97c50';
const METAL = '#8e959b';
const DARK = '#30353a';
const WHITE = '#f3f3ef';

export interface DrawCtx {
  m: Mesher;
  it: Item;
  baseY: number;
  w: number;
  d: number;
  h: number;
  hw: number;
  hd: number;
  color: string;
  base2: string;
  local: (p: Pt) => Pt;
  rb: (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, col?: string, r?: number) => void;
  cyl: (x: number, z: number, r: number, y0: number, y1: number, col?: string) => void;
  frontDisc: (cx: number, cy: number, z: number, r: number, col?: string, seg?: number) => void;
  tone: (hex: string, k: number) => string;
  v3: (x: number, y: number, z: number) => [number, number, number];
}

/** Dessine un meuble dans le repère centré de l'objet, directement dans le mesher. */
export function buildItem(m: Mesher, source: Item, base: number) {
  const it: Item = { ...source, elevation: itemElevation(source), kind: shapeOf(source.kind) };
  const w = it.w;
  const d = it.d;
  const h = it.h;
  const baseY = base + itemElevation(it);
  const color = paint(it.color ?? '#bbbbbb');
  const hw = w / 2;
  const hd = d / 2;
  const c = { x: it.x, y: it.y };
  const local = (p: Pt) => rotatePoint({ x: it.x + p.x, y: it.y + p.y }, c, it.rotation);
  const rb = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, col = color, r = 0.04) =>
    m.prism(roundedRect(x0, x1, z0, z1, r).map(local), baseY + y0, baseY + y1, col, col, col);
  const cyl = (x: number, z: number, r: number, y0: number, y1: number, col = color) => m.prism(circlePts(x, z, r).map(local), baseY + y0, baseY + y1, col, col, col);
  const v3 = (x: number, y: number, z: number): [number, number, number] => {
    const q = local({ x, y: z });
    return [q.x, baseY + y, q.y];
  };
  const frontDisc = (cx: number, cy: number, z: number, r: number, col = color, seg = 18) => {
    const center = v3(cx, cy, z);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      m.triangle(col, center, v3(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z), v3(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z));
    }
  };
  const legs = (inset: number, top: number, col = paint(DARK), r = 0.018) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(a * (hw - inset), b * (hd - inset), r, 0, top, col);
  };
  const tone = (hex: string, k: number) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return paint(`#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`);
  };
  const base2 = it.color ?? '#bbbbbb';
  const ctx: DrawCtx = { m, it, baseY, w, d, h, hw, hd, color, base2, local, rb, cyl, frontDisc, tone, v3 };
  if (buildGardenItem(ctx) || buildMoreItem(ctx) || buildElecItem(ctx) || buildRoomItem(ctx) || buildIkeaItem(ctx)) return;
  switch (it.kind) {
    case 'sofa':
      rb(-hw, hw, -hd, hd, 0.1, 0.36, color, 0.08);
      rb(-hw, hw, hd - 0.24, hd, 0.3, h, color, 0.08);
      rb(-hw, -hw + 0.2, -hd, hd, 0.3, 0.6, color, 0.07);
      rb(hw - 0.2, hw, -hd, hd, 0.3, 0.6, color, 0.07);
      rb(-hw + 0.22, -0.01, -hd + 0.03, hd - 0.25, 0.36, 0.47, tone(base2, 1.12), 0.06);
      rb(0.01, hw - 0.22, -hd + 0.03, hd - 0.25, 0.36, 0.47, tone(base2, 1.12), 0.06);
      legs(0.08, 0.1);
      break;
    case 'armchair':
      rb(-hw, hw, -hd, hd, 0.16, 0.4, color, 0.08);
      rb(-hw, hw, hd - 0.18, hd, 0.36, h, color, 0.07);
      rb(-hw, -hw + 0.14, -hd, hd, 0.36, 0.58, color, 0.06);
      rb(hw - 0.14, hw, -hd, hd, 0.36, 0.58, color, 0.06);
      legs(0.08, 0.16, paint(WOOD));
      break;
    case 'coffee-table':
    case 'dining-table':
    case 'desk':
      rb(-hw, hw, -hd, hd, h - 0.04, h, color, 0.02);
      legs(0.07, h - 0.04, paint(it.kind === 'desk' ? DARK : WOOD), 0.022);
      if (it.kind === 'desk') rb(-0.25, 0.25, -hd + 0.06, -hd + 0.09, h, h + 0.3, paint(DARK), 0.005);
      break;
    case 'tv-unit':
      rb(-hw, hw, -hd, hd, 0.08, h, color, 0.015);
      rb(-hw * 0.72, hw * 0.72, -0.02, 0.02, h + 0.06, h + 0.72, paint('#111417'), 0.01);
      break;
    case 'bookcase':
      rb(-hw, hw, -hd, hd, 0, h, tone(base2, 0.72), 0.005);
      for (let i = 0; i < 5; i++) {
        const y = 0.06 + (i * (h - 0.12)) / 5;
        rb(-hw + 0.03, hw - 0.03, -hd - 0.012, hd * 0.2, y, y + 0.025, color, 0.003);
        for (let j = 0; j < 7; j++) {
          const x = -hw + 0.08 + (j * (w - 0.16)) / 7;
          rb(x, x + 0.09, -hd - 0.006, hd * 0.1, y + 0.03, y + 0.2 + (j % 3) * 0.03, paint(['#7f9fdc', '#e9806e', '#f3c969', '#5fbfa8', '#a98ccf'][(i + j) % 5]), 0.004);
        }
      }
      break;
    case 'chair':
      rb(-hw, hw, -hd, hd, 0.42, 0.46, color, 0.04);
      rb(-hw, hw, hd - 0.04, hd, 0.46, h, color, 0.015);
      legs(0.04, 0.42, paint(WOOD), 0.014);
      break;
    case 'office-chair':
      cyl(0, 0, 0.26, 0.03, 0.07, paint(DARK));
      cyl(0, 0, 0.025, 0.07, 0.42, paint(METAL));
      rb(-0.24, 0.24, -0.24, 0.22, 0.42, 0.5, color, 0.08);
      rb(-0.22, 0.22, 0.2, 0.25, 0.55, h, color, 0.05);
      break;
    case 'plant':
      cyl(0, 0, hw * 0.55, 0, 0.32, paint('#c47a55'));
      cyl(0, 0, 0.02, 0.32, h * 0.65, paint('#5a4632'));
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const r = hw * (0.25 + (i % 3) * 0.24);
        cyl(Math.cos(a) * r, Math.sin(a) * r, hw * 0.42, h * (0.48 + (i % 4) * 0.13), h * (0.6 + (i % 4) * 0.13), i % 2 ? color : tone(base2, 1.2));
      }
      break;
    case 'rug':
      rb(-hw, hw, -hd, hd, 0.002, 0.012, color, 0.01);
      break;
    case 'counter':
    case 'sink-unit':
    case 'hob':
    case 'island': {
      const top = paint(it.kind === 'island' ? '#ece9e1' : '#6a6e70');
      rb(-hw + 0.01, hw - 0.01, -hd + 0.03, hd, 0.1, h - 0.04, color, 0.004);
      rb(-hw, hw, -hd, hd, h - 0.04, h, top, 0.006);
      const fronts = Math.max(1, Math.round(w / 0.6));
      if (it.kind !== 'island') for (let i = 1; i < fronts; i++) rb(-hw + (i * w) / fronts - 0.003, -hw + (i * w) / fronts + 0.003, hd - 0.002, hd + 0.002, 0.12, h - 0.06, tone(base2, 0.72), 0.001);
      if (it.kind === 'sink-unit') {
        rb(-hw * 0.5, hw * 0.1, -hd + 0.1, hd - 0.1, h - 0.005, h + 0.001, paint(METAL), 0.03);
        cyl(hw * 0.25, -hd + 0.08, 0.014, h, h + 0.28, paint(METAL));
      }
      if (it.kind === 'hob') {
        rb(-hw + 0.03, hw - 0.03, -hd + 0.04, hd - 0.04, h, h + 0.006, paint('#111417'), 0.01);
        rb(-hw + 0.04, hw - 0.04, hd - 0.002, hd + 0.004, 0.2, 0.74, paint('#17191c'), 0.003);
      }
      break;
    }
    case 'fridge':
    case 'washer':
      rb(-hw, hw, -hd, hd, 0.02, h, color, 0.03);
      if (it.kind === 'fridge') {
        rb(-hw + 0.01, hw - 0.01, hd - 0.005, hd + 0.003, h * 0.64, h * 0.645, tone(base2, 0.7), 0.001);
        rb(hw - 0.08, hw - 0.055, hd, hd + 0.03, h * 0.45, h * 0.6, paint(METAL), 0.006);
      } else {
        frontDisc(0, h * 0.47, hd + 0.004, w * 0.32, paint('#9fa5ac'));
        frontDisc(0, h * 0.47, hd + 0.007, w * 0.24, paint('#20242a'));
        rb(0.02, hw - 0.04, hd - 0.002, hd + 0.003, h - 0.11, h - 0.04, paint(DARK), 0.003);
      }
      break;
    case 'bed-double':
    case 'bed-single': {
      rb(-hw, hw, -hd, hd, 0.08, 0.28, paint(WOOD), 0.03);
      rb(-hw - 0.02, hw + 0.02, -hd - 0.05, -hd, 0, 1, paint(WOOD), 0.012);
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0.28, h - 0.04, paint(WHITE), 0.06);
      rb(-hw - 0.005, hw + 0.005, -hd + 0.55, hd, 0.3, h, color, 0.05);
      const n = it.kind === 'bed-double' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const pw = (w - 0.2) / n;
        const x = -hw + 0.1 + i * pw;
        rb(x + 0.02, x + pw - 0.02, -hd + 0.08, -hd + 0.46, h - 0.04, h + 0.08, paint('#fbfbf7'), 0.08);
      }
      break;
    }
    case 'wardrobe':
    case 'dresser':
    case 'nightstand': {
      rb(-hw, hw, -hd, hd, 0.04, h, color, 0.008);
      const n = it.kind === 'wardrobe' ? Math.max(2, Math.round(w / 0.6)) : 1;
      for (let i = 1; i < n; i++) rb(-hw + (i * w) / n - 0.003, -hw + (i * w) / n + 0.003, hd - 0.001, hd + 0.003, 0.06, h - 0.02, tone(base2, 0.65), 0.001);
      if (it.kind !== 'wardrobe') for (const k of [0.35, 0.7]) rb(-hw + 0.02, hw - 0.02, hd - 0.001, hd + 0.003, h * k, h * k + 0.006, tone(base2, 0.65), 0.001);
      break;
    }
    case 'basin':
    case 'handbasin':
      if (it.kind === 'basin') rb(-hw, hw, -hd, hd, 0.25, h - 0.05, paint(WOOD), 0.01);
      else cyl(0, -hd + 0.05, 0.03, 0.2, h - 0.05, paint(METAL));
      rb(-hw, hw, -hd, hd, h - 0.05, h, color, 0.03);
      m.prism(circlePts(0, 0.03, Math.min(hw, hd) * 0.68).map(local), baseY + h, baseY + h + 0.002, paint('#d9dcdc'), null);
      cyl(0, -hd + 0.05, 0.012, h, h + 0.17, paint(METAL));
      break;
    case 'toilet':
      rb(-hw + 0.02, hw - 0.02, -hd, -hd + 0.17, 0.4, h, color, 0.03);
      cyl(0, 0.05, hw * 0.92, 0, 0.4, color);
      cyl(0, 0.05, hw * 0.98, 0.4, 0.43, paint('#ffffff'));
      break;
    case 'shower':
      rb(-hw, hw, -hd, hd, 0, 0.04, paint('#e8eaea'), 0.02);
      rb(-hw, -hw + 0.012, -hd, hd, 0.04, h, 'glass', 0.002);
      rb(-hw, hw, hd - 0.012, hd, 0.04, h, 'glass', 0.002);
      cyl(hw - 0.12, -hd + 0.05, 0.012, 0.04, 2, paint(METAL));
      cyl(hw - 0.12, -hd + 0.2, 0.1, 1.98, 2, paint(METAL));
      break;
    case 'bathtub':
      rb(-hw, hw, -hd, hd, 0, h, color, 0.1);
      rb(-hw + 0.07, hw - 0.07, -hd + 0.07, hd - 0.07, h - 0.002, h + 0.002, paint('#cfe0e4'), 0.16);
      break;
    case 'stove':
      cyl(0, 0, Math.min(hw, hd), 0.1, h * 0.72, color);
      cyl(0, 0, 0.07, h * 0.72, h + 1, paint(DARK));
      break;
    case 'heat-pump':
      rb(-hw, hw, -hd, hd, 0, h, color, 0.05);
      break;
    case 'outdoor-unit':
      rb(-hw, hw, -hd, hd, 0.04, h, color, 0.02);
      frontDisc(-hw * 0.2, h * 0.52, hd + 0.004, Math.min(h * 0.4, w * 0.34), paint(METAL), 24);
      frontDisc(-hw * 0.2, h * 0.52, hd + 0.007, Math.min(h * 0.36, w * 0.3), paint(DARK), 24);
      for (const a of [-1, 1]) rb(a * hw * 0.7 - 0.03, a * hw * 0.7 + 0.03, -hd, hd, 0, 0.04, paint(DARK), 0.004);
      break;
    case 'panel':
      rb(-hw, hw, -hd, hd, 0, h, color, 0.012);
      break;
    case 'radiator': {
      const n = Math.floor(w / 0.07);
      for (let i = 0; i < n; i++) rb(-hw + i * 0.07, -hw + i * 0.07 + 0.05, -hd, hd, 0, h, color, 0.012);
      break;
    }
    case 'bed-perso': {
      for (const a of [-1, 1]) {
        cyl(a * (hw - 0.1), hd - 0.12, 0.032, 0, 0.12, paint(WOOD));
        cyl(a * (hw - 0.1), -hd + 0.12, 0.025, 0, 0.12, paint(METAL));
      }
      rb(-hw, hw, -hd, hd, 0.12, 0.28, paint('#f2f2ef'), 0.02);
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0.28, 0.44, paint(WHITE), 0.05);
      rb(-hw - 0.005, hw + 0.005, -hd + 0.01, hd - 0.01, 0.34, 0.455, color, 0.05);
      rb(-hw - 0.01, hw + 0.01, -hd + d * 0.3, hd + 0.01, 0.42, h, tone(base2, 1.12), 0.07);
      rb(-hw + 0.1, -0.05, -hd + 0.08, -hd + 0.44, 0.45, 0.57, color, 0.07);
      rb(0.05, hw - 0.1, -hd + 0.08, -hd + 0.44, 0.45, 0.57, paint('#fbfbf7'), 0.07);
      break;
    }
    case 'cododo': {
      const frame = color;
      const mesh = paint('#c8c4bc');
      const pad = paint('#ead9c8');
      rb(-hw + 0.04, -hw + 0.09, -hd, hd, 0, 0.05, frame, 0.015);
      rb(hw - 0.09, hw - 0.04, -hd, hd, 0, 0.05, frame, 0.015);
      for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(a * (hw - 0.05), b * (hd - 0.05), 0.022, 0.05, 0.77, frame);
      rb(-hw + 0.05, hw - 0.05, -0.02, 0.02, 0.18, 0.22, frame, 0.01);
      rb(-hw + 0.05, hw - 0.05, -hd + 0.04, hd - 0.04, 0.41, 0.44, frame, 0.02);
      rb(-hw + 0.04, hw - 0.04, -hd + 0.03, -hd + 0.06, 0.43, 0.77, frame, 0.01);
      rb(-hw + 0.03, -hw + 0.06, -hd + 0.04, hd - 0.04, 0.43, 0.77, frame, 0.01);
      rb(hw - 0.06, hw - 0.03, -hd + 0.04, hd - 0.04, 0.43, 0.77, frame, 0.01);
      rb(-hw + 0.06, hw - 0.06, hd - 0.04, hd - 0.01, 0.43, 0.68, mesh, 0.008);
      rb(-hw + 0.06, hw - 0.06, -hd + 0.06, hd - 0.05, 0.43, 0.52, pad, 0.03);
      rb(-hw + 0.03, hw - 0.03, -hd + 0.02, -hd + 0.07, 0.76, h, frame, 0.02);
      rb(-hw + 0.02, hw - 0.02, hd - 0.05, hd - 0.01, 0.68, 0.72, frame, 0.015);
      break;
    }
    case 'crate-nightstand': {
      const plank = tone(base2, 1.15);
      rb(-hw, hw, -hd, hd, 0, 0.02, color, 0.004);
      rb(-hw, hw, -hd, hd, h - 0.02, h, color, 0.004);
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * (hw - 0.015) - 0.01, a * (hw - 0.015) + 0.01, b * (hd - 0.015) - 0.01, b * (hd - 0.015) + 0.01, 0.02, h - 0.02, plank, 0.002);
        const sx0 = a < 0 ? -hw : hw - 0.016;
        const sx1 = a < 0 ? -hw + 0.016 : hw;
        for (const [sy0, sy1] of [[0.02, 0.09], [0.12, 0.2], [0.23, 0.3]]) rb(sx0, sx1, -hd, hd, sy0, sy1, plank, 0.002);
      }
      for (const [by0, by1] of [[0.04, 0.12], [0.19, 0.27]]) rb(-hw + 0.016, hw - 0.016, -hd, -hd + 0.018, by0, by1, color, 0.002);
      break;
    }
    case 'washer-perso': {
      rb(-hw, hw, -hd, hd, 0.02, h, paint('#f2f3f4'), 0.02);
      rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.002, 0.71, 0.716, paint('#cfd3d7'), 0.001);
      rb(-hw + 0.03, -0.09, hd - 0.002, hd + 0.003, 0.725, 0.755, paint('#dce0e4'), 0.003);
      rb(0.06, 0.22, hd - 0.002, hd + 0.003, 0.735, 0.815, paint('#1e2228'), 0.004);
      frontDisc(-0.01, 0.775, hd + 0.005, 0.038, paint('#bfc4ca'));
      frontDisc(-0.01, 0.775, hd + 0.008, 0.028, paint('#f2f3f4'));
      frontDisc(0, 0.39, hd + 0.004, 0.195, paint('#9fa5ac'));
      frontDisc(0, 0.39, hd + 0.007, 0.14, paint('#20242a'));
      rb(0.11, 0.23, hd - 0.002, hd + 0.002, 0.04, 0.11, paint('#dce0e4'), 0.002);
      break;
    }
    case 'dryer-perso': {
      rb(-hw, hw, -hd, hd, 0.02, h, paint('#f4f5f6'), 0.02);
      rb(-hw + 0.005, hw - 0.005, hd - 0.004, hd + 0.003, 0.72, h - 0.005, paint('#1d2024'), 0.006);
      rb(-hw + 0.025, -0.09, hd - 0.002, hd + 0.003, 0.685, 0.708, paint('#cfd3d7'), 0.003);
      frontDisc(-0.02, 0.785, hd + 0.006, 0.042, paint('#c4c9cf'));
      frontDisc(0, 0.44, hd + 0.004, 0.225, paint('#14171b'));
      frontDisc(0, 0.44, hd + 0.007, 0.185, paint('#22262c'));
      rb(-hw + 0.04, -0.02, hd - 0.002, hd + 0.002, 0.05, 0.19, paint('#e2e5e8'), 0.002);
      for (let i = 0; i < 4; i++) rb(0.06, 0.24, hd - 0.002, hd + 0.003, 0.065 + i * 0.028, 0.077 + i * 0.028, paint('#30353a'), 0.002);
      break;
    }
    case 'laundry-tower': {
      rb(-hw, hw, -hd, hd, 0.02, 0.85, paint('#f2f3f4'), 0.02);
      rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.002, 0.72, 0.726, paint('#cfd3d7'), 0.001);
      rb(0.06, 0.22, hd - 0.002, hd + 0.003, 0.735, 0.82, paint('#1e2228'), 0.004);
      frontDisc(-0.02, 0.775, hd + 0.005, 0.036, paint('#bfc4ca'));
      frontDisc(0, 0.39, hd + 0.004, 0.19, paint('#9fa5ac'));
      frontDisc(0, 0.39, hd + 0.007, 0.135, paint('#20242a'));
      rb(-hw + 0.01, hw - 0.01, -hd + 0.01, hd - 0.01, 0.85, 0.88, paint('#e2e4e6'), 0.01);
      rb(-hw, hw, -hd, hd, 0.88, h, paint('#f4f5f6'), 0.02);
      rb(-hw + 0.005, hw - 0.005, hd - 0.004, hd + 0.003, 1.59, h - 0.005, paint('#1d2024'), 0.006);
      frontDisc(-0.04, 1.655, hd + 0.006, 0.042, paint('#c4c9cf'));
      frontDisc(0, 1.32, hd + 0.004, 0.225, paint('#14171b'));
      frontDisc(0, 1.32, hd + 0.007, 0.185, paint('#22262c'));
      for (let i = 0; i < 4; i++) rb(0.06, 0.24, hd - 0.002, hd + 0.003, 0.94 + i * 0.026, 0.952 + i * 0.026, paint('#30353a'), 0.002);
      break;
    }
    case 'tv-wood-stand': {
      rb(-0.13, -0.04, -hd + 0.02, -hd + 0.11, 0, 1.18, color, 0.008);
      rb(0.04, 0.13, -hd + 0.02, -hd + 0.11, 0, 1.18, color, 0.008);
      rb(-0.13, 0.13, -hd + 0.02, -hd + 0.18, 0.45, 0.52, color, 0.008);
      rb(-0.13, 0.13, -hd + 0.02, -hd + 0.18, 1.1, 1.18, color, 0.008);
      rb(-hw, hw, -hd + 0.12, -hd + 0.16, 1.06, 1.64, paint('#111418'), 0.01);
      rb(-hw + 0.015, hw - 0.015, -hd + 0.16, -hd + 0.166, 1.075, 1.625, paint('#1c2026'), 0.004);
      break;
    }
    case 'piano-keyboard': {
      const stand = paint('#1e2126');
      rb(-hw + 0.06, -hw + 0.1, -hd + 0.02, hd - 0.02, 0, 0.03, stand, 0.006);
      rb(hw - 0.1, hw - 0.06, -hd + 0.02, hd - 0.02, 0, 0.03, stand, 0.006);
      rb(-hw + 0.06, -hw + 0.1, -0.02, 0.03, 0.03, 0.7, stand, 0.006);
      rb(hw - 0.1, hw - 0.06, -0.02, 0.03, 0.03, 0.7, stand, 0.006);
      rb(-hw + 0.08, hw - 0.08, -0.02, 0.02, 0.28, 0.38, stand, 0.006);
      rb(-hw, hw, -hd + 0.02, hd - 0.02, 0.7, 0.765, paint('#20242a'), 0.01);
      rb(-hw + 0.06, hw - 0.06, 0, hd - 0.03, 0.755, h, paint('#f5f5f2'), 0.004);
      const sharp = [1, 1, 0, 1, 1, 1, 0];
      const slots = 28;
      const kw = (w - 0.14) / slots;
      for (let i = 0; i < slots; i++) {
        if (!sharp[i % 7]) continue;
        const kx = -hw + 0.07 + i * kw;
        rb(kx + kw * 0.22, kx + kw * 0.78, 0, 0.09, 0.775, h + 0.01, paint('#15171a'), 0.002);
      }
      break;
    }
    case 'kallax-2x4': {
      const bin = paint('#d9dce0');
      const inner = paint('#b8bcc2');
      rb(-hw, hw, -hd, hd, 0, 0.04, color, 0.006);
      rb(-hw, hw, -hd, hd, h - 0.04, h, color, 0.006);
      rb(-hw, -hw + 0.04, -hd, hd, 0.04, h - 0.04, color, 0.006);
      rb(hw - 0.04, hw, -hd, hd, 0.04, h - 0.04, color, 0.006);
      rb(-hw + 0.04, hw - 0.04, -hd, -hd + 0.01, 0.04, h - 0.04, inner, 0.002);
      rb(-0.012, 0.012, -hd, hd, 0.04, h - 0.04, color, 0.004);
      for (const sy of [0.38, 0.73, 1.08]) rb(-hw + 0.04, hw - 0.04, -hd, hd, sy, sy + 0.024, color, 0.004);
      rb(-hw + 0.045, -0.016, hd - 0.02, hd, 1.11, h - 0.045, color, 0.004);
      rb(0.016, hw - 0.045, hd - 0.02, hd, 1.11, h - 0.045, color, 0.004);
      frontDisc(-0.31, 1.15, hd + 0.005, 0.011, paint(METAL));
      frontDisc(0.07, 1.15, hd + 0.005, 0.011, paint(METAL));
      for (const [bx0, bx1, by0, by1] of [
        [-hw + 0.05, -0.02, 0.045, 0.36],
        [-hw + 0.05, -0.02, 0.41, 0.71],
        [-hw + 0.05, -0.02, 0.76, 1.06],
        [0.02, hw - 0.05, 0.41, 0.71],
      ]) {
        rb(bx0, bx1, -hd + 0.03, hd - 0.015, by0, by1, bin, 0.01);
      }
      break;
    }
    case 'metal-shelf': {
      const deck = paint('#c8a97e');
      const rail = paint(METAL);
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          rb(a * (hw - 0.018) - 0.018, a * (hw - 0.018) + 0.018, b * (hd - 0.018) - 0.018, b * (hd - 0.018) + 0.018, 0, h, color, 0.004);
        }
      }
      for (const sy of [0.08, 0.48, 0.9, 1.32, 1.74]) {
        rb(-hw, hw, -hd, -hd + 0.012, sy - 0.025, sy, rail, 0.002);
        rb(-hw, hw, hd - 0.012, hd, sy - 0.025, sy, rail, 0.002);
        rb(-hw, -hw + 0.012, -hd, hd, sy - 0.025, sy, rail, 0.002);
        rb(hw - 0.012, hw, -hd, hd, sy - 0.025, sy, rail, 0.002);
        rb(-hw + 0.015, hw - 0.015, -hd + 0.015, hd - 0.015, sy - 0.005, sy + 0.012, deck, 0.004);
      }
      break;
    }
    case 'baby-bed': {
      const mat = paint('#cbb79b');
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * (hw - 0.02) - 0.02, a * (hw - 0.02) + 0.02, b * (hd - 0.02) - 0.02, b * (hd - 0.02) + 0.02, 0, h, color, 0.005);
      }
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0.27, 0.31, color, 0.01);
      rb(-hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, 0.31, 0.42, mat, 0.03);
      for (const z of [-hd + 0.02, hd - 0.02]) {
        rb(-hw, hw, z - 0.015, z + 0.015, h - 0.04, h, color, 0.005);
        rb(-hw, hw, z - 0.015, z + 0.015, 0.25, 0.29, color, 0.005);
        for (let i = 1; i <= 11; i++) {
          const bx = -hw + (i * w) / 12;
          cyl(bx, z, 0.009, 0.29, h - 0.04, color);
        }
      }
      for (const x of [-hw + 0.02, hw - 0.02]) {
        rb(x - 0.015, x + 0.015, -hd, hd, h - 0.04, h, color, 0.005);
        rb(x - 0.015, x + 0.015, -hd, hd, 0.25, 0.29, color, 0.005);
        for (let i = 1; i <= 5; i++) {
          const bz = -hd + (i * d) / 6;
          cyl(x, bz, 0.009, 0.29, h - 0.04, color);
        }
      }
      cyl(hw - 0.18, hd - 0.02, 0.012, h, 1.22, paint(WOOD));
      rb(hw - 0.38, hw - 0.16, hd - 0.22, hd, 1.19, 1.22, paint(WOOD), 0.005);
      break;
    }
    case 'kallax-4x6': {
      const bin = paint('#e1e2e5');
      const inner = paint('#2a2e33');
      const toys = ['#4b7bb8', '#c8554b', '#569b6c', '#e0b84f', '#8b6bb5'];
      rb(-hw, hw, -hd, hd, 0, 0.04, color, 0.006);
      rb(-hw, hw, -hd, hd, h - 0.04, h, color, 0.006);
      rb(-hw, -hw + 0.04, -hd, hd, 0.04, h - 0.04, color, 0.006);
      rb(hw - 0.04, hw, -hd, hd, 0.04, h - 0.04, color, 0.006);
      rb(-hw + 0.04, hw - 0.04, -hd, -hd + 0.01, 1.49, h - 0.04, inner, 0.002);
      const cw = (w - 0.08) / 4;
      for (let c = 1; c < 4; c++) {
        const cx = -hw + 0.04 + c * cw;
        rb(cx - 0.012, cx + 0.012, -hd, hd, 0.04, h - 0.04, color, 0.004);
      }
      const ys = [0.04, 0.39, 0.74, 1.09, 1.44, 1.49, 1.85, h - 0.04];
      for (const sy of [0.39, 0.74, 1.09, 1.44, 1.49, 1.85]) rb(-hw + 0.04, hw - 0.04, -hd, hd, sy - 0.012, sy + 0.012, color, 0.004);
      for (let col = 0; col < 4; col++) {
        const x0 = -hw + 0.045 + col * cw + (col > 0 ? 0.012 : 0);
        const x1 = -hw + 0.045 + (col + 1) * cw - (col < 3 ? 0.022 : 0.01);
        for (let r = 0; r < 4; r++) rb(x0, x1, -hd + 0.03, hd - 0.015, ys[r] + 0.015, ys[r + 1] - 0.015, bin, 0.01);
        for (let r = 5; r < 7; r++) {
          for (let j = 0; j < 3; j++) {
            const bx0 = x0 + 0.01 + j * ((x1 - x0 - 0.02) / 3);
            const bx1 = bx0 + (x1 - x0 - 0.04) / 3;
            rb(bx0, bx1, -hd + 0.05, hd - 0.03, ys[r] + 0.015, ys[r + 1] - 0.04, paint(toys[(col + r + j) % toys.length]), 0.004);
          }
        }
      }
      break;
    }
    case 'bamboo-rack': {
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * (hw - 0.03) - 0.015, a * (hw - 0.03) + 0.015, b * (hd - 0.04) - 0.015, b * (hd - 0.04) + 0.015, 0, h, color, 0.005);
        rb(a * (hw - 0.03) - 0.015, a * (hw - 0.03) + 0.015, -hd + 0.03, hd - 0.03, 0.12, 0.15, color, 0.004);
      }
      rb(-hw + 0.04, hw - 0.04, -hd + 0.05, hd - 0.05, 0.13, 0.155, color, 0.004);
      cyl(0, 0, 0.012, h - 0.07, h - 0.045, color);
      rb(-hw + 0.03, hw - 0.03, -0.014, 0.014, h - 0.07, h - 0.045, color, 0.01);
      const clothes = ['#2d4159', '#ece8df', '#6f7782', '#394f6b'];
      for (let i = 0; i < 4; i++) {
        const cx = -hw + 0.14 + i * 0.17;
        rb(cx - 0.065, cx + 0.065, -0.14, 0.14, 0.72, h - 0.12, paint(clothes[i]), 0.015);
      }
      break;
    }
    case 'changing-table': {
      const mat = paint('#b8afa2');
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * (hw - 0.025) - 0.022, a * (hw - 0.025) + 0.022, b * (hd - 0.025) - 0.022, b * (hd - 0.025) + 0.022, 0, h, color, 0.006);
      }
      for (const sy of [0.15, 0.48, 0.81]) rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, sy, sy + 0.028, color, 0.005);
      for (const x of [-hw + 0.02, hw - 0.02]) {
        rb(x - 0.012, x + 0.012, -hd + 0.02, hd - 0.02, 0.83, h, color, 0.005);
        for (let i = 1; i <= 4; i++) cyl(x, -hd + (i * d) / 5, 0.009, 0.17, 0.81, color);
      }
      rb(-hw + 0.02, hw - 0.02, -hd + 0.01, -hd + 0.034, 0.83, h, color, 0.005);
      rb(-hw + 0.05, hw - 0.05, -hd + 0.04, hd - 0.03, 0.838, 0.895, mat, 0.03);
      break;
    }
    case 'kids-bookcase': {
      for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(a * (hw - 0.05), b * (hd - 0.05), 0.016, 0, 0.06, paint(WOOD));
      rb(-hw, -hw + 0.022, -hd, hd, 0.06, h - 0.05, color, 0.005);
      rb(hw - 0.022, hw, -hd, hd, 0.06, h - 0.05, color, 0.005);
      rb(-hw, hw, -hd, -hd + 0.02, 0.06, h, color, 0.008);
      rb(-hw + 0.02, hw - 0.02, -hd, hd, 0.06, 0.085, color, 0.004);
      const bookCols = ['#5a8fc2', '#e07a5f', '#f2cc8f', '#81b29a'];
      for (let s = 0; s < 3; s++) {
        const sy = 0.12 + s * 0.21;
        rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd, sy, sy + 0.02, color, 0.003);
        rb(-hw + 0.02, hw - 0.02, hd - 0.02, hd, sy + 0.05, sy + 0.08, color, 0.004);
        for (let j = 0; j < 4; j++) {
          const bx = -hw + 0.05 + j * ((w - 0.12) / 4);
          rb(bx, bx + 0.11, -hd + 0.04, hd - 0.03, sy + 0.02, sy + 0.18, paint(bookCols[(s + j) % 4]), 0.004);
        }
      }
      break;
    }
    case 'gaming-desk': {
      const dark = paint('#1d2024');
      for (const a of [-1, 1]) {
        rb(a * (hw - 0.14) - 0.03, a * (hw - 0.14) + 0.03, -hd + 0.06, hd - 0.06, 0, 0.035, dark, 0.006);
        rb(a * (hw - 0.14) - 0.025, a * (hw - 0.14) + 0.025, -0.04, 0.04, 0.035, 0.71, dark, 0.004);
      }
      rb(-hw, hw, -hd, hd, 0.71, h, color, 0.015);
      rb(-0.48, 0.48, -0.05, hd - 0.05, h, h + 0.006, paint('#191c20'), 0.005);
      rb(-hw + 0.04, -hw + 0.26, -hd + 0.08, -hd + 0.52, h, 1.18, dark, 0.01);
      rb(-0.04, 0.04, -hd + 0.05, -hd + 0.11, h, 1.06, dark, 0.006);
      for (const sx of [-0.31, 0.31]) {
        rb(sx - 0.28, sx + 0.28, -hd + 0.14, -hd + 0.17, 0.88, 1.22, paint('#14171a'), 0.008);
        rb(sx - 0.265, sx + 0.265, -hd + 0.17, -hd + 0.175, 0.895, 1.205, paint('#315b8c'), 0.003);
      }
      rb(-0.22, 0.18, 0.1, 0.24, h + 0.006, h + 0.024, dark, 0.004);
      rb(0.24, 0.31, 0.12, 0.22, h + 0.006, h + 0.028, dark, 0.012);
      break;
    }
    case 'indus-shelf-tall': {
      const steel = paint('#1e2125');
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * (hw - 0.015) - 0.012, a * (hw - 0.015) + 0.012, b * (hd - 0.015) - 0.012, b * (hd - 0.015) + 0.012, 0, h, steel, 0.003);
        rb(a * (hw - 0.015) - 0.012, a * (hw - 0.015) + 0.012, -hd, hd, h - 0.024, h, steel, 0.003);
      }
      for (const sy of [0.1, 0.46, 0.84, 1.22, 1.6]) rb(-hw + 0.02, hw - 0.02, -hd + 0.015, hd - 0.015, sy, sy + 0.024, color, 0.004);
      break;
    }
    case 'indus-bookcase-3': {
      const steel = paint('#1e2125');
      const cols: [number, number, number[]][] = [
        [-hw, -0.3, [0.1, 0.46, 0.84, 1.22, 1.6]],
        [-0.3, 0.3, [0.1, 0.46, 0.84, 1.22]],
        [0.3, hw, [0.1, 0.46, 0.84, 1.22, 1.6]],
      ];
      for (const [cx0, cx1, shelves] of cols) {
        const ch = shelves.at(-1)! + 0.14;
        for (const x of [cx0 + 0.015, cx1 - 0.015]) {
          for (const z of [-hd + 0.015, hd - 0.015]) rb(x - 0.011, x + 0.011, z - 0.011, z + 0.011, 0, ch, steel, 0.002);
          rb(x - 0.011, x + 0.011, -hd + 0.01, hd - 0.01, ch - 0.022, ch, steel, 0.002);
        }
        for (const sy of shelves) rb(cx0 + 0.02, cx1 - 0.02, -hd + 0.015, hd - 0.015, sy, sy + 0.024, color, 0.003);
      }
      rb(-0.18, 0.15, -hd + 0.06, hd - 0.06, 0.484, 0.68, paint('#3b4a5a'), 0.005);
      rb(-hw + 0.08, -0.45, -hd + 0.06, hd - 0.06, 0.864, 1.05, paint('#a65c42'), 0.004);
      break;
    }
    case 'corner-sofa': {
      const trim = tone(base2, 0.93);
      const head = tone(base2, 0.96);
      for (const lx of [-hw + 0.08, -0.2, hw - 0.08]) for (const lz of [-hd + 0.08, -hd + 0.86]) cyl(lx, lz, 0.02, 0, 0.05, paint(DARK));
      for (const lx of [-hw + 0.08, -hw + 0.88]) cyl(lx, hd - 0.08, 0.02, 0, 0.05, paint(DARK));
      rb(-hw, hw, -hd, -hd + 0.95, 0.05, 0.44, color, 0.06);
      rb(-hw, -hw + 0.98, -hd + 0.7, hd, 0.05, 0.44, color, 0.06);
      rb(-hw, hw, -hd, -hd + 0.24, 0.42, 0.72, trim, 0.05);
      rb(-hw + 0.2, hw - 0.22, -hd, -hd + 0.18, 0.72, h, head, 0.04);
      rb(hw - 0.22, hw, -hd, -hd + 0.95, 0.42, 0.64, trim, 0.05);
      rb(-hw, -hw + 0.2, -hd, hd - 0.08, 0.42, 0.64, trim, 0.05);
      rb(-hw + 0.24, -hw + 0.58, -hd + 0.26, -hd + 0.44, 0.44, 0.66, paint('#bfc4ca'), 0.04);
      break;
    }
    case 'tv-living-set': {
      const dark = paint('#1c1f24');
      for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(a * (hw - 0.1), b * (hd - 0.07), 0.018, 0, 0.08, paint(DARK));
      rb(-hw, hw, -hd, hd, 0.08, 0.48, color, 0.012);
      rb(-hw + 0.02, -0.32, hd - 0.02, hd + 0.005, 0.1, 0.46, dark, 0.004);
      rb(0.32, hw - 0.02, hd - 0.02, hd + 0.005, 0.1, 0.46, dark, 0.004);
      rb(-0.3, 0.3, hd - 0.05, hd + 0.002, 0.1, 0.44, paint('#2b2f36'), 0.002);
      rb(-0.72, 0.72, -hd + 0.02, -hd + 0.065, 0.96, h, paint('#111418'), 0.01);
      rb(-0.705, 0.705, -hd + 0.065, -hd + 0.07, 0.975, h - 0.015, paint('#1c2026'), 0.004);
      break;
    }
    case 'indus-shelf-light': {
      const steel = paint('#1e2125');
      for (const a of [-1, 1]) for (const b of [-1, 1]) rb(a * (hw - 0.02) - 0.012, a * (hw - 0.02) + 0.012, b * (hd - 0.02) - 0.012, b * (hd - 0.02) + 0.012, 0, h, steel, 0.003);
      for (const sy of [0.14, 0.56, 0.98]) rb(-hw + 0.01, hw - 0.01, -hd + 0.01, hd - 0.01, sy, sy + 0.028, color, 0.004);
      rb(-0.32, -0.08, -hd + 0.04, hd - 0.06, 0.588, 0.8, paint('#7f9fdc'), 0.004);
      rb(-0.06, 0.14, -hd + 0.04, hd - 0.06, 0.588, 0.78, paint('#e07a5f'), 0.004);
      break;
    }
    case 'wire-coffee-table': {
      const wire = paint('#1d2024');
      cyl(0, 0, hw * 0.72, 0, 0.02, wire);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        cyl(Math.cos(a) * hw * 0.72, Math.sin(a) * hw * 0.72, 0.008, 0.02, h - 0.025, wire);
      }
      cyl(0, 0, hw, h - 0.025, h, color);
      break;
    }
    case 'high-chair': {
      const legCol = color;
      for (const a of [-1, 1]) {
        rb(a * (hw - 0.04) - 0.018, a * (hw - 0.04) + 0.018, -hd, hd, 0, 0.032, legCol, 0.006);
        rb(a * (hw - 0.04) - 0.016, a * (hw - 0.04) + 0.016, -0.03, 0.03, 0.032, 0.8, legCol, 0.005);
      }
      rb(-hw + 0.04, hw - 0.04, -0.05, 0.16, 0.29, 0.32, legCol, 0.005);
      rb(-hw + 0.04, hw - 0.04, -0.1, 0.14, 0.53, 0.56, legCol, 0.008);
      rb(-hw + 0.06, hw - 0.06, -0.14, 0.16, 0.56, h, paint('#a8adb3'), 0.04);
      break;
    }
    case 'dining-wood-set': {
      const leg = tone(base2, 0.92);
      rb(-hw, hw, -hd, hd, h - 0.045, h, color, 0.02);
      rb(-hw + 0.07, hw - 0.07, -hd + 0.07, hd - 0.07, h - 0.11, h - 0.045, tone(base2, 0.9), 0.005);
      for (const a of [-1, 1]) for (const b of [-1, 1]) rb(a * (hw - 0.065) - 0.035, a * (hw - 0.065) + 0.035, b * (hd - 0.065) - 0.035, b * (hd - 0.065) + 0.035, 0, h - 0.045, leg, 0.006);
      break;
    }
    case 'bar-stool': {
      const leg = paint('#1e2125');
      for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(a * (hw - 0.05), b * (hd - 0.05), 0.013, 0, 0.74, leg);
      rb(-hw + 0.05, hw - 0.05, -hd + 0.05, hd - 0.05, 0.26, 0.28, leg, 0.006);
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0.74, 0.79, paint('#282c32'), 0.04);
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, -hd + 0.07, 0.79, h, paint('#282c32'), 0.025);
      break;
    }
    default:
      rb(-hw, hw, -hd, hd, 0, h, color, 0.02);
  }
}
