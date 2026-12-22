import type { Pt } from '../model/types';
import type { DrawCtx } from './furniture';
import { circlePts } from './mesher';

const paint = (c: string) => `paint:${c}`;
const DARK = '#24272c';
const METAL = '#92989e';
const WHITE = '#f4f4f1';
const WOOD = '#b58d5e';

/** Modélisation 3D des meubles IKEA (tous réactifs à it.color / nuancier réel ; dos au mur en -hd). */
export function buildIkeaItem(ctx: DrawCtx): boolean {
  const { m, it, baseY, w, d, h, hw, hd, color, base2, local, rb, cyl, tone } = ctx;
  const kind = it.kind;
  if (!kind.startsWith('ikea-')) return false;

  const legCol = paint(kind.includes('landskrona') ? METAL : kind.includes('poang') || kind.includes('ekenaset') || kind.includes('lisabo') ? WOOD : DARK);
  const cushion = tone(base2, 1.08);
  const backCol = tone(base2, 0.92);

  // Canapés d'angle / méridienne en L
  if (kind === 'ikea-kivik-meridienne' || kind === 'ikea-soderhamn-meridienne' || kind === 'ikea-friheten') {
    const chW = kind === 'ikea-kivik-meridienne' ? 0.96 : kind === 'ikea-soderhamn-meridienne' ? 0.93 : 0.90;
    const seatD = 0.95;
    const lPts: Pt[] = [
      { x: -hw, y: -hd }, { x: hw, y: -hd }, { x: hw, y: -hd + seatD },
      { x: -hw + chW, y: -hd + seatD }, { x: -hw + chW, y: hd }, { x: -hw, y: hd },
    ];
    m.prism(lPts.map(local), baseY + 0.08, baseY + 0.42, color, color, backCol);
    rb(-hw, hw, -hd, -hd + 0.22, 0.40, h, backCol, 0.05);
    rb(-hw, -hw + 0.16, -hd, hd, 0.40, 0.62, backCol, 0.04);
    rb(hw - 0.16, hw, -hd, -hd + seatD, 0.40, 0.62, backCol, 0.04);
    rb(-hw + 0.16, hw - 0.16, -hd + 0.22, -hd + seatD - 0.03, 0.40, 0.48, cushion, 0.05);
    rb(-hw + 0.16, -hw + chW - 0.03, -hd + 0.22, hd - 0.04, 0.40, 0.48, cushion, 0.05);
    return true;
  }

  // Canapés droits
  if (kind.startsWith('ikea-kivik-') || kind.startsWith('ikea-soderhamn-') || kind.startsWith('ikea-landskrona-') || kind === 'ikea-klippan') {
    const legH = kind.startsWith('ikea-landskrona-') || kind.startsWith('ikea-soderhamn-') ? 0.14 : 0.06;
    const arm = kind.startsWith('ikea-kivik-') ? 0.20 : kind.startsWith('ikea-soderhamn-') ? 0.08 : 0.14;
    for (const ax of [-hw + 0.08, hw - 0.08]) for (const az of [-hd + 0.08, hd - 0.08]) cyl(ax, az, 0.02, 0, legH, legCol);
    rb(-hw, hw, -hd, hd, legH, 0.38, color, 0.05);
    rb(-hw, hw, -hd, -hd + 0.22, 0.36, h, backCol, 0.05);
    rb(-hw, -hw + arm, -hd, hd, 0.36, kind === 'ikea-klippan' ? h : 0.62, backCol, 0.04);
    rb(hw - arm, hw, -hd, hd, 0.36, kind === 'ikea-klippan' ? h : 0.62, backCol, 0.04);
    const seats = kind.endsWith('-3') ? 3 : 2;
    const sw = (w - arm * 2) / seats;
    for (let i = 0; i < seats; i++) {
      const x0 = -hw + arm + i * sw + 0.01;
      rb(x0, x0 + sw - 0.02, -hd + 0.23, hd - 0.02, 0.38, 0.46, cushion, 0.04);
    }
    return true;
  }

  // Fauteuils
  if (kind === 'ikea-strandmon' || kind === 'ikea-poang' || kind === 'ikea-ekenaset') {
    const legH = kind === 'ikea-poang' ? 0.26 : 0.18;
    for (const ax of [-hw + 0.07, hw - 0.07]) for (const az of [-hd + 0.07, hd - 0.07]) cyl(ax, az, 0.02, 0, legH, legCol);
    rb(-hw + 0.04, hw - 0.04, -hd, hd, legH, 0.40, color, 0.06);
    rb(-hw + 0.06, hw - 0.06, -hd, -hd + 0.18, 0.38, h, backCol, 0.06);
    rb(-hw, -hw + 0.10, -hd, hd - 0.06, legH, 0.62, kind === 'ikea-poang' ? paint(WOOD) : backCol, 0.04);
    rb(hw - 0.10, hw, -hd, hd - 0.06, legH, 0.62, kind === 'ikea-poang' ? paint(WOOD) : backCol, 0.04);
    if (kind === 'ikea-strandmon') {
      rb(-hw, -hw + 0.12, -hd, -hd + 0.30, 0.62, h - 0.04, backCol, 0.04);
      rb(hw - 0.12, hw, -hd, -hd + 0.30, 0.62, h - 0.04, backCol, 0.04);
    }
    return true;
  }

  if (kind === 'ikea-repose-pieds') {
    for (const ax of [-hw + 0.06, hw - 0.06]) for (const az of [-hd + 0.06, hd - 0.06]) cyl(ax, az, 0.018, 0, 0.18, paint(WOOD));
    rb(-hw, hw, -hd, hd, 0.18, h, color, 0.06);
    return true;
  }

  // Tables
  if (kind === 'ikea-lisabo-ronde') {
    cyl(0, 0, hw, h - 0.035, h, color);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      cyl(Math.cos(a) * hw * 0.65, Math.sin(a) * hd * 0.65, 0.022, 0, h - 0.035, tone(base2, 0.9));
    }
    return true;
  }
  if (kind === 'ikea-stockholm-basse') {
    m.prism(circlePts(0, 0, 1, 24).map((p) => local({ x: p.x * hw, y: p.y * hd })), baseY + h - 0.035, baseY + h, color, color, color);
    for (const ax of [-hw * 0.6, hw * 0.6]) for (const az of [-hd * 0.45, hd * 0.45]) cyl(ax, az, 0.02, 0, h - 0.035, tone(base2, 0.85));
    rb(-hw * 0.55, hw * 0.55, -hd * 0.42, hd * 0.42, 0.14, 0.165, tone(base2, 0.9), 0.01);
    return true;
  }
  if (kind === 'ikea-norden-rabats') {
    rb(-0.13, 0.13, -hd, hd, 0, h - 0.03, color, 0.01);
    rb(-hw, hw, -hd, hd, h - 0.03, h, tone(base2, 1.04), 0.012);
    return true;
  }
  if (
    kind === 'ikea-lack-basse' ||
    kind === 'ikea-lack-carree' ||
    kind === 'ikea-fjallbo-basse' ||
    kind === 'ikea-lisabo-140' ||
    kind === 'ikea-ekedalen-120' ||
    kind === 'ikea-morbylanga-220'
  ) {
    const leg = kind === 'ikea-fjallbo-basse' ? paint(DARK) : tone(base2, 0.88);
    const thick = kind === 'ikea-lack-basse' || kind === 'ikea-lack-carree' ? 0.05 : 0.04;
    rb(-hw, hw, -hd, hd, h - thick, h, color, 0.015);
    if (kind === 'ikea-fjallbo-basse') rb(-hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, 0.12, 0.145, paint(DARK), 0.005);
    for (const ax of [-hw + 0.05, hw - 0.05]) for (const az of [-hd + 0.05, hd - 0.05]) cyl(ax, az, kind.includes('lack') ? 0.025 : 0.022, 0, h - thick, leg);
    return true;
  }

  // Chaises & banc
  if (kind === 'ikea-odger-chaise' || kind === 'ikea-tobias-chaise' || kind === 'ikea-stefan-chaise') {
    const lCol = kind === 'ikea-tobias-chaise' ? paint(METAL) : color;
    for (const ax of [-hw + 0.04, hw - 0.04]) for (const az of [-hd + 0.04, hd - 0.04]) cyl(ax, az, 0.014, 0, 0.44, lCol);
    rb(-hw, hw, -hd, hd, 0.44, 0.475, kind === 'ikea-tobias-chaise' ? 'glass' : color, 0.04);
    rb(-hw + 0.02, hw - 0.02, -hd, -hd + 0.04, 0.47, h, kind === 'ikea-tobias-chaise' ? 'glass' : color, 0.025);
    return true;
  }
  if (kind === 'ikea-ekedalen-banc') {
    rb(-hw, hw, -hd, hd, h - 0.04, h, color, 0.015);
    for (const ax of [-hw + 0.05, hw - 0.05]) for (const az of [-hd + 0.05, hd - 0.05]) cyl(ax, az, 0.02, 0, h - 0.04, tone(base2, 0.9));
    return true;
  }

  // Rangement & déco
  if (kind.startsWith('ikea-besta-') || kind === 'ikea-fjallbo-tv') {
    const legH = kind === 'ikea-fjallbo-tv' ? 0.08 : 0.04;
    rb(-hw, hw, -hd, hd, legH, h, color, 0.008);
    if (kind === 'ikea-fjallbo-tv') {
      rb(-hw + 0.02, hw - 0.02, hd - 0.01, hd + 0.006, 0.12, h - 0.14, paint('#1e2226'), 0.004);
      rb(-hw, hw, -hd, hd, h - 0.03, h, paint(WOOD), 0.006);
    } else {
      const bays = Math.max(2, Math.round(w / 0.6));
      for (let i = 1; i < bays; i++) rb(-hw + (i * w) / bays - 0.003, -hw + (i * w) / bays + 0.003, hd - 0.002, hd + 0.006, legH + 0.02, h - 0.02, tone(base2, 0.72), 0.001);
    }
    return true;
  }
  if (kind === 'ikea-billy-80' || kind === 'ikea-billy-40' || kind === 'ikea-hemnes-vitrine' || kind === 'ikea-vittsjo') {
    const frame = kind === 'ikea-vittsjo' ? paint(DARK) : tone(base2, 0.85);
    rb(-hw, hw, -hd, hd, 0, h, frame, 0.005);
    for (let i = 0; i < 5; i++) {
      const sy = 0.08 + (i * (h - 0.2)) / 5;
      rb(-hw + 0.02, hw - 0.02, hd - 0.02, hd + 0.005, sy, sy + 0.025, color, 0.003);
    }
    if (kind === 'ikea-hemnes-vitrine') rb(-hw + 0.04, hw - 0.04, hd - 0.01, hd + 0.006, 0.65, h - 0.08, 'glass', 0.004);
    return true;
  }
  if (kind === 'ikea-kallax-2x2' || kind === 'ikea-kallax-4x4') {
    const cols = kind === 'ikea-kallax-4x4' ? 4 : 2;
    rb(-hw, hw, -hd, hd, 0, 0.035, color, 0.005);
    rb(-hw, hw, -hd, hd, h - 0.035, h, color, 0.005);
    rb(-hw, -hw + 0.035, -hd, hd, 0.035, h - 0.035, color, 0.005);
    rb(hw - 0.035, hw, -hd, hd, 0.035, h - 0.035, color, 0.005);
    for (let i = 1; i < cols; i++) {
      const sx = -hw + (w * i) / cols;
      const sy = (h * i) / cols;
      rb(sx - 0.012, sx + 0.012, -hd, hd, 0.035, h - 0.035, color, 0.003);
      rb(-hw + 0.035, hw - 0.035, -hd, hd, sy - 0.012, sy + 0.012, color, 0.003);
    }
    return true;
  }
  if (kind === 'ikea-raskog') {
    for (const ax of [-hw + 0.03, hw - 0.03]) for (const az of [-hd + 0.03, hd - 0.03]) cyl(ax, az, 0.012, 0.04, h, color);
    for (const sy of [0.12, 0.42, 0.72]) rb(-hw, hw, -hd, hd, sy, sy + 0.06, color, 0.015);
    return true;
  }
  if (kind === 'ikea-hektar-lamp') {
    cyl(0, 0, 0.16, 0, 0.04, color);
    cyl(0, 0, 0.015, 0.04, h - 0.18, color);
    cyl(0, 0, 0.21, h - 0.22, h, color);
    cyl(0, 0, 0.16, h - 0.23, h - 0.21, paint('#fff2d0'));
    return true;
  }
  if (kind === 'ikea-stoense-tapis') {
    rb(-hw, hw, -hd, hd, 0.002, h, color, 0.015);
    return true;
  }

  // Chambre
  if (kind.startsWith('ikea-malm-lit-') || kind === 'ikea-hemnes-lit-160') {
    rb(-hw, hw, -hd, hd, 0.08, 0.30, color, 0.015);
    rb(-hw - 0.02, hw + 0.02, -hd, -hd + 0.06, 0, h, color, 0.01);
    rb(-hw + 0.04, hw - 0.04, -hd + 0.06, hd - 0.04, 0.30, 0.50, paint(WHITE), 0.05);
    rb(-hw + 0.03, hw - 0.03, -hd + 0.56, hd - 0.02, 0.34, 0.54, paint('#cfd6dc'), 0.05);
    rb(-hw + 0.12, -0.05, -hd + 0.12, -hd + 0.48, 0.50, 0.62, paint('#fbfbf7'), 0.06);
    rb(0.05, hw - 0.12, -hd + 0.12, -hd + 0.48, 0.50, 0.62, paint('#fbfbf7'), 0.06);
    return true;
  }
  if (kind === 'ikea-malm-chevet' || kind.startsWith('ikea-malm-commode-') || kind === 'ikea-hemnes-commode-3') {
    rb(-hw, hw, -hd, hd, 0.02, h, color, 0.008);
    const rows = kind === 'ikea-malm-chevet' ? 2 : kind === 'ikea-malm-commode-4' ? 4 : 3;
    for (let i = 1; i < rows; i++) {
      const sy = (h * i) / rows;
      rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.005, sy - 0.004, sy + 0.004, tone(base2, 0.72), 0.001);
    }
    return true;
  }
  if (kind.startsWith('ikea-pax-')) {
    rb(-hw, hw, -hd, hd, 0.04, h, color, 0.006);
    const doors = Math.max(2, Math.round(w / 0.5));
    for (let i = 1; i < doors; i++) rb(-hw + (w * i) / doors - 0.003, -hw + (w * i) / doors + 0.003, hd - 0.002, hd + 0.006, 0.06, h - 0.03, tone(base2, 0.68), 0.001);
    return true;
  }

  // Bureau
  if (kind === 'ikea-micke-angle') {
    const lPts: Pt[] = [
      { x: -hw, y: -hd }, { x: hw, y: -hd }, { x: hw, y: -hd + 0.50 },
      { x: -hw + 0.50, y: -hd + 0.50 }, { x: -hw + 0.50, y: hd }, { x: -hw, y: hd },
    ];
    m.prism(lPts.map(local), baseY + h - 0.035, baseY + h, color, color, color);
    rb(-hw, -hw + 0.04, -hd, hd, 0, h - 0.035, color, 0.004);
    rb(hw - 0.04, hw, -hd, -hd + 0.50, 0, h - 0.035, color, 0.004);
    return true;
  }
  if (kind.startsWith('ikea-micke-') || kind === 'ikea-alex-bureau' || kind.startsWith('ikea-mittzon-') || kind === 'ikea-lisabo-bureau') {
    rb(-hw, hw, -hd, hd, h - 0.035, h, color, 0.012);
    const lCol = kind.startsWith('ikea-mittzon-') ? paint(DARK) : color;
    for (const ax of [-hw + 0.05, hw - 0.05]) for (const az of [-hd + 0.06, hd - 0.06]) cyl(ax, az, 0.018, 0, h - 0.035, lCol);
    if (kind === 'ikea-alex-bureau') rb(-hw, hw, -hd, hd, h - 0.14, h - 0.035, tone(base2, 0.94), 0.005);
    return true;
  }
  if (kind === 'ikea-alex-caisson') {
    rb(-hw, hw, -hd, hd, 0.02, h, color, 0.006);
    for (let i = 1; i < 5; i++) rb(-hw + 0.01, hw - 0.01, hd - 0.002, hd + 0.005, (h * i) / 5 - 0.003, (h * i) / 5 + 0.003, tone(base2, 0.72), 0.001);
    return true;
  }
  if (kind === 'ikea-markus' || kind === 'ikea-matchspel') {
    cyl(0, 0, 0.28, 0.02, 0.06, paint(DARK));
    cyl(0, 0, 0.026, 0.06, 0.44, paint(METAL));
    rb(-0.24, 0.24, -0.22, 0.24, 0.44, 0.51, color, 0.06);
    rb(-0.23, 0.23, -0.24, -0.17, 0.52, h, color, 0.05);
    return true;
  }

  return false;
}
