import type { Pt } from '../model/types';
import type { DrawCtx } from './furniture';
import { circlePts } from './mesher';

const paint = (c: string) => `paint:${c}`;
const WOOD = '#a97c50';
const METAL = '#8e959b';
const DARK = '#2d3238';
const WHITE = '#f3f3ef';
const TOP_DARK = '#5b6064';

function quarterCirclePts(x0: number, z0: number, r: number, seg = 18): Pt[] {
  const pts: Pt[] = [{ x: x0, y: z0 }, { x: x0 + r, y: z0 }];
  for (let i = 1; i <= seg; i++) {
    const a = (i / seg) * (Math.PI / 2);
    pts.push({ x: x0 + Math.cos(a) * r, y: z0 + Math.sin(a) * r });
  }
  return pts;
}

/** Meubles de cuisine modulaires (Delinia iD / GoodHome) et salle de bain (Sensea / Brico Dépôt). */
export function buildRoomItem(ctx: DrawCtx): boolean {
  const { m, it, baseY, w, d, h, hw, hd, color, base2, local, rb, cyl, tone } = ctx;
  const kind = it.kind;

  // ---------- Cuisine ----------
  if (kind.startsWith('cui-')) {
    const top = paint(TOP_DARK);
    const front = tone(base2, 0.96);
    const seam = tone(base2, 0.72);
    const plinth = paint(DARK);

    if (kind === 'cui-angle-90') {
      const arm = 0.60;
      const bodyPts: Pt[] = [
        { x: -hw, y: -hd }, { x: hw, y: -hd }, { x: hw, y: -hd + arm },
        { x: -hw + arm, y: -hd + arm }, { x: -hw + arm, y: hd }, { x: -hw, y: hd },
      ];
      m.prism(bodyPts.map(local), baseY + 0.1, baseY + h - 0.04, color, color, plinth);
      m.prism(bodyPts.map(local), baseY + h - 0.04, baseY + h, top, top, top);
      return true;
    }

    if (kind === 'cui-haut-angle') {
      const arm = 0.35;
      const bodyPts: Pt[] = [
        { x: -hw, y: -hd }, { x: hw, y: -hd }, { x: hw, y: -hd + arm },
        { x: -hw + arm, y: -hd + arm }, { x: -hw + arm, y: hd }, { x: -hw, y: hd },
      ];
      m.prism(bodyPts.map(local), baseY, baseY + h, color, color, color);
      return true;
    }

    if (kind.startsWith('cui-bas-') || kind === 'cui-angle-106' || kind === 'cui-angle-120') {
      rb(-hw + 0.005, hw - 0.005, -hd + 0.05, hd - 0.06, 0, 0.1, plinth, 0.002);
      rb(-hw + 0.004, hw - 0.004, -hd + 0.01, hd, 0.1, h - 0.04, color, 0.004);
      rb(-hw, hw, -hd, hd, h - 0.04, h, top, 0.006);

      if (kind.startsWith('cui-bas-tiroirs-')) {
        for (const [y0, y1] of [[0.11, 0.37], [0.385, 0.65], [0.665, h - 0.05]]) {
          rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.012, y0, y1, front, 0.003);
          rb(-hw * 0.35, hw * 0.35, hd + 0.012, hd + 0.022, y1 - 0.055, y1 - 0.043, paint(METAL), 0.002);
        }
      } else if (kind === 'cui-bas-four-60') {
        rb(-hw + 0.02, hw - 0.02, hd - 0.002, hd + 0.012, 0.24, 0.82, paint('#191d22'), 0.004);
        rb(-hw + 0.06, hw - 0.06, hd + 0.01, hd + 0.026, 0.72, 0.74, paint(METAL), 0.003);
        rb(-hw + 0.04, hw - 0.04, hd + 0.008, hd + 0.016, 0.78, 0.82, paint('#2b3036'), 0.002);
      } else if (kind.startsWith('cui-bas-evier-')) {
        const two = kind === 'cui-bas-evier-120';
        rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.01, 0.11, h - 0.05, front, 0.003);
        if (w >= 0.8) rb(-0.003, 0.003, hd + 0.008, hd + 0.014, 0.12, h - 0.06, seam, 0.001);
        if (two) {
          rb(-hw + 0.08, -0.04, -hd + 0.1, hd - 0.1, h - 0.005, h + 0.003, paint(METAL), 0.03);
          rb(0.04, hw - 0.08, -hd + 0.1, hd - 0.1, h - 0.005, h + 0.003, paint(METAL), 0.03);
        } else {
          rb(-hw + 0.08, hw - 0.08, -hd + 0.1, hd - 0.1, h - 0.005, h + 0.003, paint(METAL), 0.03);
        }
        cyl(0, -hd + 0.07, 0.014, h, h + 0.28, paint(METAL));
        rb(-0.012, 0.012, -hd + 0.07, -hd + 0.21, h + 0.26, h + 0.285, paint(METAL), 0.005);
      } else if (kind === 'cui-bas-poubelle-60') {
        rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.012, 0.11, h - 0.05, front, 0.003);
        rb(-0.14, 0.14, hd + 0.012, hd + 0.022, h - 0.14, h - 0.128, paint(METAL), 0.002);
      } else {
        rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.01, 0.11, h - 0.05, front, 0.003);
        if (w >= 0.8) rb(-0.003, 0.003, hd + 0.008, hd + 0.014, 0.12, h - 0.06, seam, 0.001);
        const hx = w >= 0.8 ? -0.05 : hw - 0.07;
        rb(hx - 0.008, hx + 0.008, hd + 0.01, hd + 0.022, h - 0.24, h - 0.12, paint(METAL), 0.003);
      }
      return true;
    }

    if (kind === 'cui-etagere-120') {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.006);
      rb(-hw + 0.18, -hw + 0.21, -hd, -hd + 0.05, -0.08, 0, paint(DARK), 0.003);
      rb(hw - 0.21, hw - 0.18, -hd, -hd + 0.05, -0.08, 0, paint(DARK), 0.003);
      return true;
    }

    if (kind.startsWith('cui-haut-')) {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.004);
      if (kind === 'cui-haut-vitre-80') {
        rb(-hw + 0.04, -0.02, hd - 0.002, hd + 0.008, 0.05, h - 0.05, 'glass', 0.004);
        rb(0.02, hw - 0.04, hd - 0.002, hd + 0.008, 0.05, h - 0.05, 'glass', 0.004);
      } else {
        rb(-hw + 0.006, hw - 0.006, hd - 0.002, hd + 0.008, 0.01, h - 0.01, front, 0.003);
        if (w >= 0.8 && !kind.includes('relevable')) rb(-0.003, 0.003, hd + 0.006, hd + 0.012, 0.01, h - 0.01, seam, 0.001);
        if (kind.includes('relevable')) rb(-0.14, 0.14, hd + 0.008, hd + 0.018, 0.04, 0.055, paint(METAL), 0.002);
      }
      return true;
    }

    if (kind.startsWith('cui-col-') || kind === 'cui-demi-col-60') {
      rb(-hw + 0.005, hw - 0.005, -hd + 0.05, hd - 0.06, 0, 0.1, plinth, 0.002);
      rb(-hw, hw, -hd, hd, 0.1, h, color, 0.005);
      if (kind === 'cui-col-four-60') {
        rb(-hw + 0.02, hw - 0.02, hd - 0.002, hd + 0.012, 0.78, 1.38, paint('#191d22'), 0.004);
        rb(-hw + 0.06, hw - 0.06, hd + 0.01, hd + 0.026, 1.28, 1.30, paint(METAL), 0.003);
        rb(-hw + 0.02, hw - 0.02, hd - 0.002, hd + 0.012, 1.42, 1.80, paint('#1e2228'), 0.004);
      } else if (kind === 'cui-demi-col-60') {
        rb(-hw + 0.02, hw - 0.02, hd - 0.002, hd + 0.012, 0.74, 1.34, paint('#191d22'), 0.004);
        rb(-hw, hw, -hd, hd, h - 0.03, h, top, 0.005);
      } else if (kind === 'cui-col-frigo-60') {
        rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.008, 0.76, 0.768, seam, 0.001);
        rb(hw - 0.08, hw - 0.06, hd + 0.008, hd + 0.022, 0.96, 1.18, paint(METAL), 0.004);
      } else {
        rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.008, 0.12, h - 0.02, front, 0.003);
        rb(hw - 0.08, hw - 0.06, hd + 0.008, hd + 0.022, 0.98, 1.22, paint(METAL), 0.004);
      }
      return true;
    }

    if (kind === 'cui-plaque-domino-30' || kind.startsWith('cui-plaque-ind-') || kind === 'cui-plaque-aspirante-80' || kind === 'cui-plaque-vitro-60' || kind.startsWith('cui-plaque-gaz-') || kind === 'cui-plaque-mixte-60') {
      const isGas = kind.startsWith('cui-plaque-gaz-');
      rb(-hw, hw, -hd, hd, 0, h * 0.65, paint('#8e959b'), 0.006);
      rb(-hw + 0.008, hw - 0.008, -hd + 0.008, hd - 0.008, h * 0.55, h, color, 0.008);
      if (isGas) {
        const grate = paint('#222529');
        for (const sx of [-w * 0.27, w * 0.27]) for (const sz of [-d * 0.23, d * 0.23]) {
          cyl(sx, sz, 0.035, h, h + 0.012, grate);
          rb(sx - 0.075, sx + 0.075, sz - 0.008, sz + 0.008, h + 0.006, h + 0.018, grate, 0.002);
          rb(sx - 0.008, sx + 0.008, sz - 0.075, sz + 0.075, h + 0.006, h + 0.018, grate, 0.002);
        }
        if (kind === 'cui-plaque-gaz-5f-75') cyl(0, 0, 0.052, h, h + 0.016, grate);
      } else {
        const ring = paint('#5a626b');
        const zones: [number, number, number][] =
          kind === 'cui-plaque-domino-30'
            ? [[0, -d * 0.22, 0.07], [0, d * 0.22, 0.06]]
            : kind === 'cui-plaque-ind-3f-60'
              ? [[-w * 0.24, -d * 0.20, 0.08], [-w * 0.24, d * 0.20, 0.07], [w * 0.20, 0, 0.11]]
              : kind === 'cui-plaque-aspirante-80'
                ? [[-w * 0.30, -d * 0.22, 0.08], [-w * 0.30, d * 0.22, 0.08], [w * 0.30, -d * 0.22, 0.08], [w * 0.30, d * 0.22, 0.08]]
                : [[-w * 0.24, -d * 0.22, 0.08], [-w * 0.24, d * 0.22, 0.08], [w * 0.24, -d * 0.22, 0.08], [w * 0.24, d * 0.22, 0.08]];
        for (const [zx, zz, zr] of zones) cyl(zx, zz, zr, h, h + 0.003, ring);
        if (kind === 'cui-plaque-aspirante-80') rb(-0.07, 0.07, -0.14, 0.14, h, h + 0.006, paint('#14171a'), 0.01);
        if (kind === 'cui-plaque-mixte-60') {
          for (const sz of [-d * 0.22, d * 0.22]) cyl(-w * 0.24, sz, 0.032, h, h + 0.014, paint('#222529'));
        }
      }
      return true;
    }

    if (kind === 'cui-plaque-60' || kind === 'cui-plaque-80' || kind === 'cui-cuisiniere-90') {
      rb(-hw + 0.005, hw - 0.005, -hd + 0.05, hd - 0.06, 0, 0.1, plinth, 0.002);
      rb(-hw, hw, -hd, hd, 0.1, h - 0.04, color, 0.004);
      rb(-hw, hw, -hd, hd, h - 0.04, h, top, 0.005);
      rb(-hw + 0.03, hw - 0.03, -hd + 0.04, hd - 0.04, h, h + 0.007, paint('#14171a'), 0.008);
      if (kind === 'cui-cuisiniere-90') {
        rb(-hw + 0.02, -0.02, hd - 0.002, hd + 0.012, 0.18, 0.76, paint('#181b1f'), 0.004);
        rb(0.02, hw - 0.02, hd - 0.002, hd + 0.012, 0.18, 0.76, paint('#181b1f'), 0.004);
      }
      return true;
    }

    if (kind === 'cui-lv-60' || kind === 'cui-lv-45' || kind === 'cui-cave-vin-30') {
      rb(-hw, hw, -hd, hd, 0.02, h, color, 0.006);
      if (kind === 'cui-cave-vin-30') {
        rb(-hw + 0.03, hw - 0.03, hd - 0.002, hd + 0.008, 0.1, h - 0.1, paint('#1b1f25'), 0.004);
        for (const sy of [0.24, 0.38, 0.52, 0.66]) rb(-hw + 0.04, hw - 0.04, hd + 0.004, hd + 0.009, sy, sy + 0.015, paint(WOOD), 0.002);
      } else {
        rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.006, h - 0.12, h - 0.01, paint('#242930'), 0.002);
        rb(-0.14, 0.14, hd + 0.006, hd + 0.016, h - 0.16, h - 0.145, paint(METAL), 0.003);
      }
      return true;
    }

    if (kind === 'cui-frigo-60' || kind === 'cui-frigo-us') {
      rb(-hw, hw, -hd, hd, 0.02, h, color, 0.025);
      if (kind === 'cui-frigo-us') {
        rb(-0.004, 0.004, hd - 0.002, hd + 0.006, 0.04, h - 0.02, paint('#22262b'), 0.001);
        rb(-hw + 0.1, -hw + 0.28, hd - 0.002, hd + 0.008, 0.96, 1.32, paint('#1c2026'), 0.006);
        rb(-0.055, -0.035, hd + 0.006, hd + 0.024, 0.85, 1.38, paint(METAL), 0.004);
        rb(0.035, 0.055, hd + 0.006, hd + 0.024, 0.85, 1.38, paint(METAL), 0.004);
      } else {
        rb(-hw + 0.01, hw - 0.01, hd - 0.003, hd + 0.004, h * 0.36, h * 0.366, seam, 0.001);
        rb(hw - 0.08, hw - 0.06, hd + 0.004, hd + 0.022, h * 0.44, h * 0.62, paint(METAL), 0.004);
      }
      return true;
    }

    if (kind === 'cui-hotte-casquette-60' || kind === 'cui-hotte-tiroir-60' || kind === 'cui-hotte-groupe-52') {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.008);
      rb(-hw + 0.04, hw - 0.04, -hd + 0.04, hd - 0.04, -0.004, 0.002, paint('#2a2e33'), 0.002);
      return true;
    }
    if (kind === 'cui-hotte-inclinee-60' || kind === 'cui-hotte-inclinee-90') {
      rb(-0.12, 0.12, -hd, -hd + 0.24, h * 0.35, h, tone(base2, 0.9), 0.006);
      rb(-hw, hw, -hd + 0.08, hd, 0.02, h * 0.56, color, 0.01);
      rb(-hw + 0.02, hw - 0.02, hd - 0.01, hd + 0.006, 0.05, h * 0.52, 'glass', 0.006);
      return true;
    }
    if (kind === 'cui-hotte-ilot-90') {
      rb(-hw, hw, -hd, hd, 0, 0.09, color, 0.008);
      rb(-0.16, 0.16, -0.16, 0.16, 0.09, h, color, 0.006);
      rb(-hw + 0.06, hw - 0.06, -hd + 0.06, hd - 0.06, -0.004, 0.002, paint('#2a2e33'), 0.002);
      return true;
    }
    if (kind === 'cui-hotte-ilot-cyl-40') {
      cyl(0, 0, hw * 0.95, 0, h, color);
      cyl(0, 0, hw * 0.72, -0.004, 0.006, paint('#2a2e33'));
      return true;
    }
    if (kind === 'cui-hotte-plafond-90') {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.008);
      rb(-hw + 0.06, hw - 0.06, -hd + 0.06, hd - 0.06, -0.004, 0.004, paint('#dfe3e6'), 0.004);
      return true;
    }
    if (kind.startsWith('cui-hotte-')) {
      rb(-hw, hw, -hd, hd, 0, 0.06, color, 0.008);
      rb(-0.14, 0.14, -hd, -hd + 0.26, 0.06, h, color, 0.006);
      rb(-hw + 0.04, hw - 0.04, -hd + 0.04, hd - 0.04, -0.004, 0.002, paint('#2a2e33'), 0.002);
      return true;
    }

    if (kind.startsWith('cui-ilot-') || kind === 'cui-peninsule-180') {
      const snack = kind.startsWith('cui-ilot-') ? 0.24 : 0;
      rb(-hw + 0.01, hw - 0.01, -hd + 0.05, hd - snack - 0.05, 0, 0.1, plinth, 0.002);
      rb(-hw + 0.01, hw - 0.01, -hd, hd - snack, 0.1, h - 0.04, color, 0.005);
      rb(-hw, hw, -hd, hd, h - 0.04, h, paint('#ece9e1'), 0.006);
      return true;
    }
  }

  // ---------- Salle de bain ----------
  if (kind.startsWith('sdb-')) {
    if (kind.startsWith('sdb-bac-qdr-') || kind === 'sdb-cabine-qdr-90') {
      const pts = quarterCirclePts(-hw, -hd, Math.min(w, d));
      m.prism(pts.map(local), baseY, baseY + 0.04, color, color, color);
      cyl(-hw + 0.16, -hd + 0.16, 0.036, 0.04, 0.046, paint(METAL));
      if (kind === 'sdb-cabine-qdr-90') {
        m.prism(pts.slice(0, 2).map((q) => q).concat([{ x: hw, y: -hd + 0.02 }, { x: -hw, y: -hd + 0.02 }]).map(local), baseY + 0.04, baseY + h, paint('#eef2f4'), null);
        m.prism([{ x: -hw, y: -hd }, { x: -hw + 0.02, y: -hd }, { x: -hw + 0.02, y: hd }, { x: -hw, y: hd }].map(local), baseY + 0.04, baseY + h, paint('#eef2f4'), null);
        for (let i = 1; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const dx = b.x - a.x;
          const dz = b.y - a.y;
          const len = Math.hypot(dx, dz) || 1;
          const nx = (-dz / len) * 0.01;
          const nz = (dx / len) * 0.01;
          m.prism(
            [{ x: a.x, y: a.y }, { x: b.x, y: b.y }, { x: b.x + nx, y: b.y + nz }, { x: a.x + nx, y: a.y + nz }].map(local),
            baseY + 0.04,
            baseY + h,
            'glass',
            'glass',
            'glass',
          );
        }
      }
      return true;
    }

    if (kind.startsWith('sdb-bac-')) {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.015);
      rb(-hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, h - 0.002, h + 0.002, paint('#e8eaea'), 0.012);
      cyl(0, 0, 0.036, h, h + 0.006, paint(METAL));
      return true;
    }

    if (kind.startsWith('sdb-italienne-')) {
      rb(-hw, hw, -hd, hd, 0, 0.04, color, 0.015);
      cyl(-hw + 0.22, 0, 0.038, 0.04, 0.046, paint(METAL));
      rb(-hw, -hw + w * 0.72, hd - 0.016, hd, 0.04, h, 'glass', 0.002);
      rb(-hw, -hw + w * 0.72, hd - 0.022, hd + 0.004, h - 0.03, h, paint(DARK), 0.002);
      cyl(-hw + 0.14, -hd + 0.05, 0.014, 0.04, h - 0.02, paint(METAL));
      cyl(-hw + 0.14, -hd + 0.24, 0.11, h - 0.04, h - 0.02, paint(METAL));
      return true;
    }

    if (kind.startsWith('sdb-cabine-')) {
      rb(-hw, hw, -hd, hd, 0, 0.08, paint('#e8eaea'), 0.015);
      cyl(0, 0, 0.036, 0.08, 0.086, paint(METAL));
      rb(-hw, hw, -hd, -hd + 0.022, 0.08, h, paint('#eef1f3'), 0.003);
      rb(-hw, -hw + 0.022, -hd, hd, 0.08, h, paint('#eef1f3'), 0.003);
      rb(hw - 0.016, hw, -hd, hd, 0.08, h, 'glass', 0.002);
      rb(-hw, hw, hd - 0.016, hd, 0.08, h, 'glass', 0.002);
      rb(-hw, hw, hd - 0.022, hd + 0.004, h - 0.035, h, paint(METAL), 0.002);
      cyl(-hw + 0.08, -hd + 0.08, 0.012, 0.1, h - 0.08, paint(METAL));
      return true;
    }

    if (kind.startsWith('sdb-paroi-') || kind === 'sdb-porte-douche-90' || kind === 'sdb-pare-baignoire') {
      rb(-hw, hw, -0.006, 0.006, 0, h, 'glass', 0.002);
      const frameCol = paint(kind === 'sdb-paroi-verriere-120' ? DARK : METAL);
      rb(-hw, -hw + 0.022, -0.014, 0.014, 0, h, frameCol, 0.002);
      rb(hw - 0.022, hw, -0.014, 0.014, 0, h, frameCol, 0.002);
      rb(-hw, hw, -0.014, 0.014, h - 0.022, h, frameCol, 0.002);
      if (kind === 'sdb-paroi-verriere-120') {
        rb(-hw * 0.33 - 0.008, -hw * 0.33 + 0.008, -0.012, 0.012, 0, h, frameCol, 0.001);
        rb(hw * 0.33 - 0.008, hw * 0.33 + 0.008, -0.012, 0.012, 0, h, frameCol, 0.001);
        for (const sy of [0.5, 1.0, 1.5]) rb(-hw, hw, -0.012, 0.012, sy - 0.008, sy + 0.008, frameCol, 0.001);
      }
      return true;
    }

    if (kind === 'sdb-baignoire-angle-130') {
      const pts = quarterCirclePts(-hw, -hd, Math.min(w, d));
      m.prism(pts.map(local), baseY, baseY + h, color, color, color);
      m.prism(quarterCirclePts(-hw + 0.08, -hd + 0.08, Math.min(w, d) - 0.22).map(local), baseY + h - 0.002, baseY + h + 0.003, paint('#cfe0e4'), null);
      return true;
    }

    if (kind === 'sdb-baignoire-ilot-170') {
      m.prism(circlePts(0, 0, 1, 28).map((p) => local({ x: p.x * hw, y: p.y * hd })), baseY, baseY + h, color, color, color);
      m.prism(circlePts(0, 0, 1, 24).map((p) => local({ x: p.x * (hw - 0.08), y: p.y * (hd - 0.08) })), baseY + h - 0.002, baseY + h + 0.003, paint('#cfe0e4'), null);
      return true;
    }

    if (kind.startsWith('sdb-baignoire-')) {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.08);
      rb(-hw + 0.07, hw - 0.07, -hd + 0.07, hd - 0.07, h - 0.002, h + 0.003, paint('#cfe0e4'), 0.14);
      cyl(-hw + 0.18, -hd + 0.06, 0.012, h, h + 0.16, paint(METAL));
      return true;
    }

    if (kind.startsWith('sdb-double-vasque-')) {
      rb(-hw, hw, -hd, hd, 0.18, h - 0.05, color, 0.008);
      rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.008, h * 0.56, h * 0.57, tone(base2, 0.72), 0.001);
      rb(-hw, hw, -hd, hd, h - 0.05, h, paint(WHITE), 0.015);
      for (const sx of [-w * 0.25, w * 0.25]) {
        m.prism(circlePts(sx, 0.03, Math.min(w * 0.16, hd * 0.65)).map(local), baseY + h, baseY + h + 0.003, paint('#d8dfe2'), null);
        cyl(sx, -hd + 0.06, 0.012, h, h + 0.17, paint(METAL));
      }
      return true;
    }

    if (kind.startsWith('sdb-vasque-') || kind === 'sdb-lave-mains-40') {
      const y0 = kind.startsWith('sdb-vasque-susp-') ? 0 : 0.12;
      rb(-hw, hw, -hd, hd, y0, h - 0.05, color, 0.008);
      rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.008, (y0 + h) * 0.52, (y0 + h) * 0.535, tone(base2, 0.72), 0.001);
      rb(-hw, hw, -hd, hd, h - 0.05, h, paint(WHITE), 0.015);
      m.prism(circlePts(0, 0.03, Math.min(hw, hd) * 0.66).map(local), baseY + h, baseY + h + 0.003, paint('#d8dfe2'), null);
      cyl(0, -hd + 0.06, 0.012, h, h + 0.16, paint(METAL));
      return true;
    }

    if (kind.startsWith('sdb-colonne-') || kind === 'sdb-demi-col-35') {
      rb(-hw, hw, -hd, hd, 0, h, color, 0.008);
      rb(-hw + 0.008, hw - 0.008, hd - 0.002, hd + 0.008, 0.02, h - 0.02, tone(base2, 0.94), 0.003);
      rb(hw - 0.06, hw - 0.045, hd + 0.008, hd + 0.02, h * 0.45, h * 0.62, paint(METAL), 0.003);
      return true;
    }

    if (kind.startsWith('sdb-miroir-') || kind.startsWith('sdb-armoire-miroir-')) {
      rb(-hw, hw, -hd, hd, 0, h, paint('#2e3338'), 0.006);
      rb(-hw + 0.015, hw - 0.015, hd - 0.002, hd + 0.004, 0.015, h - 0.015, paint('#cfe0e6'), 0.004);
      if (kind.startsWith('sdb-miroir-')) rb(-hw + 0.04, hw - 0.04, hd + 0.003, hd + 0.006, h - 0.045, h - 0.025, paint('#fff8e2'), 0.002);
      return true;
    }

    if (kind === 'sdb-wc-suspendu') {
      rb(-hw, hw, -hd, -hd + 0.18, 0, h, paint('#dcdfe2'), 0.012);
      rb(-0.1, 0.1, -hd + 0.18, -hd + 0.19, 0.92, 1.06, paint('#b4bac0'), 0.004);
      cyl(0, 0.06, 0.175, 0.16, 0.42, color);
      cyl(0, 0.06, 0.185, 0.42, 0.45, paint('#ffffff'));
      return true;
    }

    if (kind === 'sdb-wc-compact') {
      rb(-hw + 0.02, hw - 0.02, -hd, -hd + 0.16, 0.38, h, color, 0.025);
      cyl(0, 0.06, hw * 0.92, 0, 0.4, color);
      cyl(0, 0.06, hw * 0.98, 0.4, 0.43, paint('#ffffff'));
      return true;
    }

    if (kind === 'sdb-bidet') {
      cyl(0, 0.03, hw * 0.9, 0, h, color);
      cyl(0, -hd + 0.08, 0.012, h, h + 0.12, paint(METAL));
      return true;
    }

    if (kind.startsWith('sdb-seche-serv-')) {
      cyl(-hw + 0.02, 0, 0.016, 0, h, color);
      cyl(hw - 0.02, 0, 0.016, 0, h, color);
      const bars = Math.max(6, Math.round(h / 0.11));
      for (let i = 0; i < bars; i++) {
        const y = 0.08 + (i * (h - 0.16)) / (bars - 1);
        rb(-hw + 0.02, hw - 0.02, -0.012, 0.012, y, y + 0.022, color, 0.008);
      }
      return true;
    }
  }

  return false;
}
