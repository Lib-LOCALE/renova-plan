import { asymPts } from '../model/geometry';
import type { DrawCtx } from './furniture';
import { circlePts } from './mesher';

const paint = (c: string) => `paint:${c}`;
const METAL = paint('#8e959b');
const DARK = paint('#23272c');

/** Dessins paramétrés par les seules dimensions, réutilisables par n'importe quel article. */
export function buildMoreItem(ctx: DrawCtx): boolean {
  const { m, it, baseY, w, d, h, hw, hd, color, base2, local, rb, cyl, frontDisc, tone, v3 } = ctx;
  if (!it.kind.startsWith('x-')) return false;
  switch (it.kind) {
    case 'x-plan':
      rb(-hw, hw, -hd, hd, 0, h, color, 0.004);
      return true;
    case 'x-evier': {
      const bowl = tone(base2, 0.7);
      rb(-hw, hw, -hd, hd, 0, h, color, 0.03);
      const bowls = w > 1.1 ? [[-hw + 0.04, -hw + 0.4], [-hw + 0.44, -hw + 0.8]] : [[-hw + 0.04, -hw + Math.min(0.5, w * 0.55)]];
      for (const [a, b] of bowls) rb(a, b, -hd + 0.09, hd - 0.04, h, h + 0.002, bowl, 0.05);
      for (let i = 0; i < 5; i++) {
        const x = bowls.at(-1)![1] + 0.05 + i * 0.045;
        if (x < hw - 0.04) rb(x, x + 0.012, -hd + 0.09, hd - 0.05, h, h + 0.002, bowl, 0.004);
      }
      const tap = (bowls[0][0] + bowls.at(-1)![1]) / 2;
      cyl(tap, -hd + 0.045, 0.014, h, h + 0.28, METAL);
      rb(tap - 0.011, tap + 0.011, -hd + 0.045, -hd + 0.2, h + 0.26, h + 0.282, METAL, 0.005);
      return true;
    }
    case 'x-cuisiniere':
      rb(-hw, hw, -hd, hd, 0.02, h - 0.01, color, 0.008);
      rb(-hw, hw, -hd, hd, h - 0.01, h, DARK, 0.008);
      for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(a * w * 0.23, b * d * 0.21, 0.075, h, h + 0.003, paint('#5a626b'));
      rb(-hw + 0.03, hw - 0.03, hd - 0.002, hd + 0.012, 0.2, h - 0.17, DARK, 0.004);
      rb(-hw + 0.06, hw - 0.06, hd + 0.012, hd + 0.03, h - 0.215, h - 0.195, METAL, 0.004);
      for (let i = 0; i < 4; i++) frontDisc(-hw + (w * (i + 1)) / 5, h - 0.07, hd + 0.004, 0.02, METAL);
      return true;
    case 'x-micro-ondes':
      rb(-hw, hw, -hd, hd, 0.01, h, color, 0.012);
      rb(-hw + 0.02, hw - 0.11, hd - 0.002, hd + 0.004, 0.035, h - 0.025, DARK, 0.003);
      frontDisc(hw - 0.055, h * 0.62, hd + 0.005, 0.022, METAL);
      return true;
    case 'x-facade':
      rb(-hw + 0.004, hw - 0.004, -hd, hd - 0.02, 0.1, h, tone(base2, 0.85), 0.004);
      rb(-hw + 0.004, hw - 0.004, -hd + 0.05, hd - 0.06, 0, 0.1, DARK, 0.002);
      rb(-hw + 0.004, hw - 0.004, hd - 0.02, hd, 0.11, h - 0.005, color, 0.003);
      rb(-0.09, 0.09, hd, hd + 0.012, h - 0.09, h - 0.078, METAL, 0.002);
      return true;
    case 'x-baignoire-asym-g':
    case 'x-baignoire-asym-d': {
      const left = it.kind.endsWith('g');
      m.prism(asymPts(w, d, left).map(local), baseY, baseY + h, color, color, color);
      m.prism(asymPts(w, d, left, 0.07).map(local), baseY + h, baseY + h + 0.003, paint('#cfe0e4'), null);
      return true;
    }
    case 'x-bati':
      for (const a of [-1, 1]) rb(a * (hw - 0.02) - 0.02, a * (hw - 0.02) + 0.02, -hd, hd, 0, h, paint('#2f5f8f'), 0.004);
      rb(-hw, hw, -hd, hd, h - 0.04, h, paint('#2f5f8f'), 0.004);
      rb(-hw + 0.05, hw - 0.05, -hd + 0.01, hd - 0.01, 0.5, h - 0.05, paint('#dfe3e6'), 0.02);
      return true;
    case 'x-lave-linge-top':
      rb(-hw, hw, -hd, hd, 0.02, h - 0.03, color, 0.015);
      rb(-hw + 0.01, hw - 0.01, -hd + 0.16, hd - 0.01, h - 0.03, h, tone(base2, 0.94), 0.015);
      rb(-hw, hw, -hd, -hd + 0.15, h - 0.03, h + 0.02, DARK, 0.01);
      return true;
    case 'x-ballon':
    case 'x-ballon-thermo': {
      // Le corps avance jusqu'à la face avant ; l'écart au mur est comblé par les pattes de fixation.
      const r = Math.min(w, d) / 2;
      const z = hd - r;
      const thermo = it.kind === 'x-ballon-thermo';
      const top = thermo ? h - 0.38 : h - 0.02;
      cyl(0, z, r, 0.04, top, color);
      cyl(0, z, r * 0.9, 0, 0.04, tone(base2, 0.8));
      if (thermo) {
        cyl(0, z, r, top + 0.012, h, paint('#3a4148'));
        for (let i = 0; i < 6; i++) cyl(0, z, r + 0.003, top + 0.06 + i * 0.045, top + 0.075 + i * 0.045, METAL);
      } else cyl(0, z, r * 0.9, top, h, tone(base2, 0.94));
      if (z - r > -hd + 0.005) for (const y of [h * 0.25, h * 0.75]) rb(-0.16, 0.16, -hd, z - r * 0.7, y, y + 0.05, METAL, 0.003);
      for (const [x, c] of [[-0.05, '#c8554b'], [0.05, '#4b7bb8']] as [number, string][]) cyl(x, z, 0.012, -0.05, 0, paint(c));
      return true;
    }
    case 'x-ballon-plat':
      rb(-hw, hw, -hd, hd, 0, h, color, Math.min(hd * 0.9, 0.12));
      rb(-0.07, 0.07, hd - 0.004, hd + 0.003, 0.06, 0.1, DARK, 0.002);
      for (const [x, c] of [[-0.05, '#c8554b'], [0.05, '#4b7bb8']] as [number, string][]) cyl(x, 0, 0.012, -0.05, 0, paint(c));
      return true;
    case 'x-ballon-h': {
      const r = Math.min(h, d) / 2;
      const ring = circlePts(hd - r, h / 2, r, 24);
      const side = tone(base2, 0.92);
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        m.quad(color, v3(-hw, a.y, a.x), v3(-hw, b.y, b.x), v3(hw, b.y, b.x), v3(hw, a.y, a.x), [[0, 0], [0, 1], [1, 1], [1, 0]]);
        m.triangle(side, v3(hw, h / 2, hd - r), v3(hw, a.y, a.x), v3(hw, b.y, b.x));
        m.triangle(side, v3(-hw, h / 2, hd - r), v3(-hw, b.y, b.x), v3(-hw, a.y, a.x));
      });
      for (const x of [-hw * 0.6, hw * 0.6]) rb(x - 0.025, x + 0.025, -hd, 0, h * 0.45, h * 0.55, METAL, 0.003);
      return true;
    }
    case 'x-block':
      rb(-hw, hw, -hd, hd, 0, h, color, 0.001);
      return true;
    case 'x-round':
      m.prism(circlePts(0, 0, 1, 40).map((q) => local({ x: q.x * hw, y: q.y * hd })), baseY, baseY + h, color, color, color);
      return true;
    case 'x-wedge': {
      const z = [-hd, hd];
      m.quad(color, v3(-hw, 0, hd), v3(hw, h, hd), v3(hw, h, -hd), v3(-hw, 0, -hd), [[0, 0], [w, 0], [w, d], [0, d]]);
      m.quad(color, v3(hw, 0, hd), v3(hw, 0, -hd), v3(hw, h, -hd), v3(hw, h, hd), [[0, 0], [d, 0], [d, h], [0, h]]);
      m.triangle(color, v3(-hw, 0, z[1]), v3(hw, 0, z[1]), v3(hw, h, z[1]));
      m.triangle(color, v3(hw, 0, z[0]), v3(-hw, 0, z[0]), v3(hw, h, z[0]));
      return true;
    }
    case 'x-guard-rail': {
      const posts = Math.max(1, Math.ceil(w / 1.2));
      const bars = Math.max(2, Math.ceil(w / 0.11));
      rb(-hw, hw, -hd, hd, h - 0.04, h, color, 0.005);
      rb(-hw, hw, -0.01, 0.01, 0.08, 0.1, color, 0.002);
      for (let i = 0; i <= posts; i++) rb(-hw + (i * (w - 0.04)) / posts, -hw + (i * (w - 0.04)) / posts + 0.04, -0.02, 0.02, 0, h - 0.04, color, 0.002);
      for (let i = 1; i < bars; i++) rb(-hw + (i * w) / bars - 0.006, -hw + (i * w) / bars + 0.006, -0.006, 0.006, 0.1, h - 0.04, color, 0.001);
      return true;
    }
    case 'x-niche': {
      const e = 0.025;
      rb(-hw, hw, -hd, -hd + 0.01, 0, h, tone(base2, 0.8), 0.001);
      rb(-hw, hw, -hd, hd, 0, e, color, 0.001);
      rb(-hw, hw, -hd, hd, h - e, h, color, 0.001);
      for (const a of [-hw, hw - e]) rb(a, a + e, -hd, hd, e, h - e, color, 0.001);
      return true;
    }
    case 'x-roof-window':
      for (const [x0, x1, z0, z1] of [[-hw, hw, -hd, -hd + 0.07], [-hw, hw, hd - 0.07, hd], [-hw, -hw + 0.07, -hd + 0.07, hd - 0.07], [hw - 0.07, hw, -hd + 0.07, hd - 0.07]]) rb(x0, x1, z0, z1, 0, h, color, 0.002);
      m.prism([{ x: -hw + 0.07, y: -hd + 0.07 }, { x: hw - 0.07, y: -hd + 0.07 }, { x: hw - 0.07, y: hd - 0.07 }, { x: -hw + 0.07, y: hd - 0.07 }].map(local), baseY + h * 0.5, baseY + h * 0.6, 'glass', null, null);
      return true;
    case 'x-chaudiere':
      rb(-hw, hw, -hd, hd, 0, h, color, 0.015);
      rb(-hw + 0.03, hw - 0.03, hd - 0.002, hd + 0.004, 0.05, 0.14, DARK, 0.004);
      for (const x of [-0.12, -0.06, 0, 0.06, 0.12]) cyl(x, -hd + 0.08, 0.01, -0.12, 0, paint('#b87333'));
      cyl(0, 0, 0.05, h, h + 0.16, paint('#eceded'));
      return true;
    case 'x-panneau':
      rb(-hw, hw, -hd, -hd + 0.03, h * 0.1, h * 0.9, METAL, 0.004);
      rb(-hw, hw, -hd + 0.03, hd, 0, h, color, 0.02);
      rb(hw - 0.1, hw - 0.02, hd, hd + 0.003, h - 0.05, h - 0.02, DARK, 0.002);
      return true;
    case 'x-poele-granules':
      rb(-hw, hw, -hd, hd, 0.03, h - 0.02, color, 0.03);
      rb(-hw - 0.005, hw + 0.005, -hd, hd + 0.005, h - 0.02, h, tone(base2, 1.5), 0.03);
      rb(-hw + 0.07, hw - 0.07, hd - 0.002, hd + 0.008, h * 0.42, h * 0.8, paint('#0f1113'), 0.004);
      rb(-hw + 0.13, hw - 0.13, hd + 0.008, hd + 0.01, h * 0.45, h * 0.56, paint('#e08a3c'), 0.004);
      return true;
  }
  return false;
}
