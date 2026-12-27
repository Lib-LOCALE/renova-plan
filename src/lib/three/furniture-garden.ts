import type { DrawCtx } from './furniture';
import { circlePts } from './mesher';

const paint = (c: string) => `paint:${c}`;
const DARK = '#24282e';
const METAL = '#9aa1a8';
const WOOD = '#9c734b';
const TIRE = '#1f2226';

/** Modélisation 3D procédurale des aménagements extérieurs, végétation et véhicules. */
export function buildGardenItem(ctx: DrawCtx): boolean {
  const { m, it, baseY, w, d, h, hw, hd, color, base2, local, rb, cyl, tone, v3 } = ctx;

  switch (it.kind) {
    case 'ext-abri-bois': {
      const eave = h * 0.78;
      const roofCol = paint('#54483f');
      // Socle + 4 murs bois
      rb(-hw, hw, -hd, hd, 0, 0.05, tone(base2, 0.75), 0.01);
      rb(-hw, hw, -hd, -hd + 0.05, 0.05, eave, color, 0.005);
      rb(-hw, -hw + 0.05, -hd, hd, 0.05, eave, color, 0.005);
      rb(hw - 0.05, hw, -hd, hd, 0.05, eave, color, 0.005);
      rb(-hw, -0.55, hd - 0.05, hd, 0.05, eave, color, 0.005);
      rb(0.55, hw, hd - 0.05, hd, 0.05, eave, color, 0.005);
      rb(-0.55, 0.55, hd - 0.05, hd, 0.05, eave, tone(base2, 0.85), 0.004);
      // Vitrage porte
      rb(-0.4, -0.1, hd - 0.02, hd + 0.01, 1.0, eave - 0.2, 'glass', 0.003);
      rb(0.1, 0.4, hd - 0.02, hd + 0.01, 1.0, eave - 0.2, 'glass', 0.003);
      // Pignons
      m.triangle(color, v3(-hw, eave, -hd), v3(-hw, eave, hd), v3(-hw, h, 0));
      m.triangle(color, v3(hw, eave, hd), v3(hw, eave, -hd), v3(hw, h, 0));
      // 2 pans de toit
      m.quad(roofCol, v3(-hw, eave, -hd), v3(-hw, h, 0), v3(hw, h, 0), v3(hw, eave, -hd), [[0, 0], [0, 1], [1, 1], [1, 0]]);
      m.quad(roofCol, v3(hw, eave, hd), v3(hw, h, 0), v3(-hw, h, 0), v3(-hw, eave, hd), [[0, 0], [0, 1], [1, 1], [1, 0]]);
      return true;
    }
    case 'ext-pergola': {
      const post = 0.11;
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          rb(a * (hw - post / 2) - post / 2, a * (hw - post / 2) + post / 2, b * (hd - post / 2) - post / 2, b * (hd - post / 2) + post / 2, 0, h - 0.16, color, 0.008);
        }
      }
      // Poutres périphériques
      rb(-hw, hw, -hd, -hd + 0.12, h - 0.18, h, color, 0.006);
      rb(-hw, hw, hd - 0.12, hd, h - 0.18, h, color, 0.006);
      rb(-hw, -hw + 0.12, -hd, hd, h - 0.18, h, color, 0.006);
      rb(hw - 0.12, hw, -hd, hd, h - 0.18, h, color, 0.006);
      // Lames orientables
      const count = Math.max(8, Math.round(w / 0.24));
      const slat = paint('#e8e7e2');
      for (let i = 0; i < count; i++) {
        const sx = -hw + 0.16 + ((i + 0.5) * (w - 0.32)) / count;
        rb(sx - 0.055, sx + 0.055, -hd + 0.12, hd - 0.12, h - 0.11, h - 0.05, slat, 0.003);
      }
      return true;
    }
    case 'ext-carport': {
      const post = 0.14;
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          rb(a * (hw - 0.18) - post / 2, a * (hw - 0.18) + post / 2, b * (hd - 0.18) - post / 2, b * (hd - 0.18) + post / 2, 0, h - 0.16, color, 0.01);
        }
      }
      rb(-hw, hw, -hd, hd, h - 0.16, h, color, 0.015);
      rb(-hw + 0.08, hw - 0.08, -hd + 0.08, hd - 0.08, h - 0.18, h - 0.15, tone(base2, 1.15), 0.01);
      return true;
    }
    case 'ext-serre': {
      const eave = h * 0.72;
      rb(-hw, hw, -hd, hd, 0, 0.08, color, 0.01);
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * hw - (a > 0 ? 0.05 : 0), a * hw + (a > 0 ? 0 : 0.05), b * hd - (b > 0 ? 0.05 : 0), b * hd + (b > 0 ? 0 : 0.05), 0.08, eave, color, 0.004);
      }
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, -hd + 0.04, 0.08, eave, 'glass', 0.002);
      rb(-hw + 0.02, hw - 0.02, hd - 0.04, hd - 0.02, 0.08, eave, 'glass', 0.002);
      rb(-hw + 0.02, -hw + 0.04, -hd + 0.02, hd - 0.02, 0.08, eave, 'glass', 0.002);
      rb(hw - 0.04, hw - 0.02, -hd + 0.02, hd - 0.02, 0.08, eave, 'glass', 0.002);
      rb(-hw, hw, -0.025, 0.025, h - 0.05, h, color, 0.004);
      m.quad('glass', v3(-hw, eave, -hd), v3(-hw, h, 0), v3(hw, h, 0), v3(hw, eave, -hd), [[0, 0], [0, 1], [1, 1], [1, 0]]);
      m.quad('glass', v3(hw, eave, hd), v3(hw, h, 0), v3(-hw, h, 0), v3(-hw, eave, hd), [[0, 0], [0, 1], [1, 1], [1, 0]]);
      return true;
    }
    case 'ext-abri-buches': {
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) rb(a * (hw - 0.03) - 0.03, a * (hw - 0.03) + 0.03, b * (hd - 0.03) - 0.03, b * (hd - 0.03) + 0.03, 0, h - 0.06, color, 0.004);
      }
      rb(-hw, hw, -hd, hd, 0, 0.08, tone(base2, 0.8), 0.005);
      rb(-hw, hw, -hd, hd, h - 0.06, h, paint('#4c4742'), 0.01);
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 6; col++) {
          const lx = -hw + 0.18 + (col * (w - 0.36)) / 5;
          rb(lx - 0.1, lx + 0.1, -hd + 0.08, hd - 0.08, 0.1 + row * 0.2, 0.27 + row * 0.2, paint(row % 2 ? '#8f6944' : '#7b5838'), 0.06);
        }
      }
      return true;
    }
    case 'ext-spa': {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.12);
      rb(-hw + 0.12, hw - 0.12, -hd + 0.12, hd - 0.12, h - 0.02, h + 0.02, paint('#eef3f5'), 0.18);
      rb(-hw + 0.22, hw - 0.22, -hd + 0.22, hd - 0.22, h - 0.12, h - 0.01, 'water', 0.2);
      return true;
    }
    case 'ext-transat': {
      for (const a of [-1, 1]) for (const b of [-1, 1]) rb(a * (hw - 0.06) - 0.03, a * (hw - 0.06) + 0.03, b * (hd - 0.14) - 0.03, b * (hd - 0.14) + 0.03, 0, 0.26, paint(DARK), 0.005);
      rb(-hw, hw, -hd, hd, 0.26, 0.33, paint(DARK), 0.02);
      rb(-hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, 0.33, h, color, 0.04);
      rb(-hw + 0.03, hw - 0.03, -hd + 0.03, -hd + 0.56, h, h + 0.28, color, 0.05);
      return true;
    }
    case 'ext-parasol': {
      rb(-0.4, 0.4, -0.4, 0.4, 0, 0.08, paint('#3b3f44'), 0.02);
      cyl(-hw + 0.22, 0, 0.035, 0.08, h - 0.1, paint(DARK));
      rb(-hw + 0.2, 0.05, -0.03, 0.03, h - 0.22, h - 0.14, paint(DARK), 0.01);
      m.prism(circlePts(0, 0, Math.min(hw, hd), 8).map(local), baseY + h - 0.2, baseY + h, color, color, color);
      return true;
    }
    case 'ext-salon-jardin': {
      rb(-hw, hw, -hd, -hd + 0.8, 0.06, 0.42, paint(DARK), 0.04);
      rb(-hw, hw, -hd, -hd + 0.18, 0.42, h, color, 0.05);
      rb(-hw + 0.06, hw - 0.06, -hd + 0.18, -hd + 0.78, 0.34, 0.46, color, 0.05);
      rb(-0.55, 0.55, 0.05, 0.72, 0, 0.4, paint(WOOD), 0.02);
      rb(-hw, -hw + 0.72, hd - 0.75, hd, 0.06, 0.44, color, 0.05);
      rb(hw - 0.72, hw, hd - 0.75, hd, 0.06, 0.44, color, 0.05);
      return true;
    }
    case 'ext-table-jardin': {
      rb(-hw, hw, -hd, hd, h - 0.045, h, color, 0.02);
      for (const a of [-1, 1]) for (const b of [-1, 1]) rb(a * (hw - 0.1) - 0.035, a * (hw - 0.1) + 0.035, b * (hd - 0.1) - 0.035, b * (hd - 0.1) + 0.035, 0, h - 0.045, paint(DARK), 0.005);
      return true;
    }
    case 'ext-barbecue': {
      rb(-0.36, 0.36, -hd + 0.04, hd - 0.04, 0.08, 0.84, paint(DARK), 0.015);
      rb(-hw, -0.36, -hd + 0.08, hd - 0.08, 0.78, 0.84, paint(METAL), 0.008);
      rb(0.36, hw, -hd + 0.08, hd - 0.08, 0.78, 0.84, paint(METAL), 0.008);
      rb(-0.38, 0.38, -hd + 0.02, hd - 0.02, 0.84, h, color, 0.04);
      for (const sx of [-0.3, 0.3]) cyl(sx, hd - 0.1, 0.08, 0, 0.16, paint(TIRE));
      return true;
    }
    case 'ext-douche-solaire': {
      rb(-hw, hw, -hd, hd, 0, 0.05, paint(WOOD), 0.02);
      rb(-0.06, 0.06, -hd + 0.04, -hd + 0.16, 0.05, h, color, 0.02);
      rb(-0.04, 0.04, -hd + 0.14, 0.08, h - 0.08, h - 0.04, paint(METAL), 0.01);
      cyl(0, 0.08, 0.08, h - 0.1, h - 0.07, paint(METAL));
      return true;
    }
    case 'ext-arbre': {
      const r = Math.min(hw, hd);
      cyl(0, 0, 0.13, 0, h * 0.5, paint('#6a4e36'));
      m.blob(color, v3(0, h * 0.56, 0), [r * 0.8, h * 0.23, r * 0.8], 1);
      m.blob(tone(base2, 1.08), v3(-r * 0.36, h * 0.66, -r * 0.24), [r * 0.58, h * 0.19, r * 0.58], 2);
      m.blob(tone(base2, 0.92), v3(r * 0.38, h * 0.62, r * 0.28), [r * 0.56, h * 0.18, r * 0.56], 3);
      m.blob(tone(base2, 1.14), v3(r * 0.08, h * 0.81, 0), [r * 0.52, h * 0.18, r * 0.52], 4);
      return true;
    }
    case 'ext-sapin': {
      const r = Math.min(hw, hd);
      cyl(0, 0, 0.12, 0, h * 0.22, paint('#5c412a'));
      const tiers: [number, number, number][] = [
        [r, 0.18, 0.42],
        [r * 0.78, 0.38, 0.64],
        [r * 0.56, 0.6, 0.84],
        [r * 0.34, 0.8, 1.0],
      ];
      for (const [rad, y0, y1] of tiers) {
        m.prism(circlePts(0, 0, rad, 10).map(local), baseY + h * y0, baseY + h * y1, color, tone(base2, 0.92), color);
      }
      return true;
    }
    case 'ext-olivier': {
      const r = Math.min(hw, hd);
      cyl(0, 0, 0.28, 0, 0.38, paint('#b96f4d'));
      cyl(0, 0, 0.1, 0.38, h * 0.56, paint('#6e5c4b'));
      m.blob(color, v3(-r * 0.1, h * 0.64, r * 0.08), [r * 0.94, h * 0.18, r * 0.94], 5);
      m.blob(tone(base2, 1.08), v3(r * 0.24, h * 0.82, -r * 0.18), [r * 0.66, h * 0.17, r * 0.66], 6);
      return true;
    }
    case 'ext-buisson': {
      const r = Math.min(hw, hd);
      m.blob(color, v3(-r * 0.3, h * 0.36, 0), [r * 0.62, h * 0.42, r * 0.62], 7);
      m.blob(tone(base2, 1.1), v3(r * 0.34, h * 0.4, -r * 0.18), [r * 0.56, h * 0.45, r * 0.56], 8);
      m.blob(tone(base2, 0.94), v3(r * 0.06, h * 0.48, r * 0.3), [r * 0.54, h * 0.47, r * 0.54], 9);
      return true;
    }
    case 'ext-potager': {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.01);
      rb(-hw + 0.06, hw - 0.06, -hd + 0.06, hd - 0.06, h - 0.08, h + 0.01, 'soil', 0.005);
      for (const dy of [-0.24, 0, 0.24]) {
        for (let i = 0; i < 4; i++) {
          const px = -hw + 0.26 + (i * (w - 0.52)) / 3;
          m.blob(paint('#5e9447'), v3(px, h + 0.07, dy), [0.11, 0.1, 0.11], i + 1);
        }
      }
      return true;
    }
    case 'ext-voiture':
    case 'ext-suv': {
      const isSuv = it.kind === 'ext-suv';
      const belt = h * 0.5;
      const cabStart = isSuv ? -hw + w * 0.24 : -hw + w * 0.26;
      const cabEnd = isSuv ? hw - 0.18 : hw - w * 0.2;
      // Carrosserie basse
      rb(-hw, hw, -hd, hd, 0.2, belt, color, 0.18);
      // Habitacle vitré + toit
      rb(cabStart, cabEnd, -hd + 0.1, hd - 0.1, belt, h - 0.06, 'glass', 0.14);
      rb(cabStart + 0.1, cabEnd - 0.1, -hd + 0.14, hd - 0.14, h - 0.08, h, color, 0.12);
      // 4 roues
      for (const wx of [-hw + 0.78, hw - 0.78]) {
        for (const wz of [-hd + 0.12, hd - 0.12]) {
          rb(wx - 0.32, wx + 0.32, wz - 0.12, wz + 0.12, 0, 0.56, paint(TIRE), 0.16);
        }
      }
      // Phares avant & feux arrière
      rb(-hw - 0.01, -hw + 0.03, -hd + 0.22, -hd + 0.52, belt - 0.18, belt - 0.05, paint('#f4f2de'), 0.01);
      rb(-hw - 0.01, -hw + 0.03, hd - 0.52, hd - 0.22, belt - 0.18, belt - 0.05, paint('#f4f2de'), 0.01);
      rb(hw - 0.03, hw + 0.01, -hd + 0.2, -hd + 0.5, belt - 0.18, belt - 0.05, paint('#b92e2e'), 0.01);
      rb(hw - 0.03, hw + 0.01, hd - 0.5, hd - 0.2, belt - 0.18, belt - 0.05, paint('#b92e2e'), 0.01);
      return true;
    }
    case 'ext-velo': {
      rb(-hw, -hw + 0.62, -0.04, 0.04, 0, 0.62, paint(TIRE), 0.24);
      rb(hw - 0.62, hw, -0.04, 0.04, 0, 0.62, paint(TIRE), 0.24);
      rb(-hw + 0.3, hw - 0.3, -0.025, 0.025, 0.42, 0.52, color, 0.01);
      rb(hw - 0.45, hw - 0.36, -hd, hd, h - 0.06, h, paint(DARK), 0.02);
      rb(-0.22, 0.08, -0.07, 0.07, 0.84, 0.9, paint(DARK), 0.03);
      return true;
    }
    case 'ext-etabli': {
      for (const a of [-1, 1]) for (const b of [-1, 1]) rb(a * (hw - 0.04) - 0.03, a * (hw - 0.04) + 0.03, b * (hd - 0.04) - 0.03, b * (hd - 0.04) + 0.03, 0, h - 0.045, paint(DARK), 0.005);
      rb(-hw + 0.04, hw - 0.04, -hd + 0.04, hd - 0.04, 0.18, 0.21, paint(DARK), 0.005);
      rb(-hw, hw, -hd, hd, h - 0.045, h, color, 0.01);
      return true;
    }
    case 'ext-boite-lettres': {
      rb(-0.04, 0.04, -0.04, 0.04, 0, h - 0.32, paint(DARK), 0.005);
      rb(-hw, hw, -hd, hd, h - 0.32, h, color, 0.02);
      rb(-hw + 0.04, hw - 0.04, hd - 0.005, hd + 0.008, h - 0.12, h - 0.08, paint(DARK), 0.002);
      return true;
    }
    case 'ext-recup-eau': {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.06);
      rb(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, h - 0.04, h + 0.02, tone(base2, 0.8), 0.04);
      rb(-0.03, 0.03, hd, hd + 0.06, 0.32, 0.38, paint(METAL), 0.01);
      return true;
    }
    case 'ext-cache-poubelle': {
      rb(-hw, hw, -hd, hd, 0, h - 0.05, color, 0.015);
      rb(-hw + 0.02, -0.02, -hd - 0.01, hd + 0.01, h - 0.05, h, tone(base2, 0.82), 0.01);
      rb(0.02, hw - 0.02, -hd - 0.01, hd + 0.01, h - 0.05, h, tone(base2, 0.82), 0.01);
      return true;
    }
    case 'ext-borne-lum': {
      rb(-hw, hw, -hd, hd, 0, h * 0.78, color, 0.015);
      rb(-hw + 0.01, hw - 0.01, -hd + 0.01, hd - 0.01, h * 0.78, h, paint('#fff4cf'), 0.015);
      return true;
    }
    case 'ext-balancoire': {
      for (const a of [-1, 1]) {
        rb(a * (hw - 0.08) - 0.04, a * (hw - 0.08) + 0.04, -hd, hd, 0, 0.08, color, 0.01);
        rb(a * (hw - 0.08) - 0.04, a * (hw - 0.08) + 0.04, -0.05, 0.05, 0.08, h - 0.06, color, 0.01);
      }
      rb(-hw, hw, -0.06, 0.06, h - 0.1, h, color, 0.015);
      for (const sx of [-0.52, 0.52]) {
        rb(sx - 0.22, sx + 0.22, -0.12, 0.12, 0.45, 0.5, paint('#c95b3c'), 0.02);
        cyl(sx - 0.2, 0, 0.012, 0.5, h - 0.1, paint(DARK));
        cyl(sx + 0.2, 0, 0.012, 0.5, h - 0.1, paint(DARK));
      }
      return true;
    }
    case 'ext-trampoline': {
      const r = Math.min(hw, hd);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        cyl(Math.cos(a) * (r - 0.08), Math.sin(a) * (r - 0.08), 0.028, 0, h, color);
      }
      m.prism(circlePts(0, 0, r, 24).map(local), baseY + 0.72, baseY + 0.82, paint('#2e5c82'), color, color);
      m.prism(circlePts(0, 0, r * 0.84, 24).map(local), baseY + 0.76, baseY + 0.84, paint('#191b1f'), paint('#191b1f'), paint('#191b1f'));
      return true;
    }
    default:
      return false;
  }
}
