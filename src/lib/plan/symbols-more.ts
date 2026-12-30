import { asymPts } from '../model/geometry';

const n = (v: number) => +v.toFixed(3);
const rect = (x: number, y: number, w: number, h: number, c = 'fd', r = 0) => `<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}"/>`;
const circle = (x: number, y: number, r: number, c = 'fd') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const line = (a: number, b: number, c: number, d: number) => `<path class="fd" d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}"/>`;
const poly = (pts: { x: number; y: number }[], c: string) => `<polygon class="${c}" points="${pts.map((p) => `${n(p.x)},${n(p.y)}`).join(' ')}"/>`;

/** Symboles 2D des dessins paramétrés `x-…`. */
export function moreItemSymbol(kind: string, w: number, d: number): string | null {
  if (!kind.startsWith('x-')) return null;
  const x = -w / 2;
  const y = -d / 2;
  const base = (c = 'fu', r = 0.01) => rect(x, y, w, d, c, r);
  switch (kind) {
    case 'x-plan':
      return base('fu-up') + line(x, -y - 0.04, -x, -y - 0.04);
    case 'x-evier': {
      const bowls = w > 1.1 ? [[x + 0.04, 0.36], [x + 0.44, 0.36]] : [[x + 0.04, Math.min(0.46, w * 0.55 - 0.04)]];
      return base('fu', 0.03) + bowls.map(([bx, bw]) => rect(bx, y + 0.09, bw, d - 0.13, 'fd', 0.05) + circle(bx + bw / 2, y + d / 2 + 0.02, 0.022)).join('');
    }
    case 'x-cuisiniere':
      return base() + [-1, 1].flatMap((a) => [-1, 1].map((b) => circle(a * w * 0.23, b * d * 0.21, 0.075))).join('');
    case 'x-micro-ondes':
      return base('fu', 0.012) + rect(x + 0.03, -y - 0.05, w - 0.14, 0.03);
    case 'x-facade':
      return base() + line(x, y, -x, -y) + line(-x, y, x, -y) + line(x, -y - 0.03, -x, -y - 0.03);
    case 'x-baignoire-asym-g':
    case 'x-baignoire-asym-d': {
      const left = kind.endsWith('g');
      return poly(asymPts(w, d, left), 'fu') + poly(asymPts(w, d, left, 0.07), 'fd') + circle(left ? x + 0.3 : -x - 0.3, 0, 0.03);
    }
    case 'x-lave-linge-top':
      return base('fu', 0.015) + rect(x + 0.03, y + 0.16, w - 0.06, d - 0.2, 'fd', 0.02);
    case 'x-ballon':
    case 'x-ballon-thermo': {
      const r = Math.min(w, d) / 2;
      const cy = -y - r;
      const bracket = d - 2 * r > 0.005 ? rect(-0.16, y, 0.32, cy - y, 'fu') : '';
      const mark = kind === 'x-ballon' ? circle(0, cy, r * 0.4) : line(-r * 0.6, cy, r * 0.6, cy) + line(0, cy - r * 0.6, 0, cy + r * 0.6);
      return bracket + circle(0, cy, r, 'fu') + mark;
    }
    case 'x-block':
      return base('fu', 0);
    case 'x-round':
      return `<ellipse class="fu" rx="${n(w / 2)}" ry="${n(d / 2)}"/>`;
    case 'x-wedge':
      return base('fu', 0) + line(x + 0.05, 0, -x - 0.05, 0) + line(-x - 0.15, -0.07, -x - 0.05, 0) + line(-x - 0.15, 0.07, -x - 0.05, 0);
    case 'x-guard-rail':
      return base('fu', 0) + line(x, 0, -x, 0);
    case 'x-niche':
      return base('fu', 0) + line(x, y, -x, -y);
    case 'x-roof-window':
      return base('fu-up', 0) + rect(x + 0.07, y + 0.07, w - 0.14, d - 0.14) + line(x + 0.07, y + 0.07, -x - 0.07, -y - 0.07) + line(x + 0.07, -y - 0.07, -x - 0.07, y + 0.07);
    case 'x-ballon-h':
      return base('fu', 0.06) + line(x + 0.05, 0, -x - 0.05, 0);
    case 'x-ballon-plat':
      return base('fu', Math.min(d * 0.45, 0.12)) + circle(0, 0, Math.min(w, d) * 0.22);
    case 'x-poele-granules':
      return base('fu', 0.03) + rect(x + 0.07, -y - 0.06, w - 0.14, 0.03);
    default:
      return base() + line(x + 0.03, 0, -x - 0.03, 0);
  }
}
