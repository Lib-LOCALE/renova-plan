import { isElectrical, isGateKind, isGlazedKind, isOutdoorWall, itemElevation, outdoorSurfaceInfo } from '../model/catalog';
import { fmtArea, fmtLen } from '../model/estimate';
import { coverColor, wallParts } from '../model/covers';
import {
  add,
  bounds,
  centroid,
  dist,
  endExtension,
  mul,
  pointInPolygon,
  polygonArea,
  rectPoints,
  solidSpans,
  wallDir,
  wallLength,
  wallNormal,
  wallOpenings,
  wallPolygon,
} from '../model/geometry';
import { CARREZ_HEIGHT, headroom, openWells, stairRect, wellRails } from '../model/roof';
import type { Dimension, DimUnit, Item, Opening, Phase, Project, Pt, Wall } from '../model/types';
import { visibleIn } from '../model/types';
import { dimPoints, levelWalls } from './hit';
import { itemSymbol, stairSymbol } from './symbols';

export interface MarkupOptions {
  highlight?: string | null;
  labels?: boolean;
  furniture?: boolean;
  electrical?: boolean;
  dims?: boolean;
  tr?: (s: string) => string;
}

const n = (v: number) => +v.toFixed(3);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const poly = (pts: Pt[]) => pts.map((p) => `${n(p.x)},${n(p.y)}`).join(' ');
const P = (p: Pt) => `${n(p.x)} ${n(p.y)}`;

export const PLAN_DEFS = `<defs>
<pattern id="pl-party" width=".09" height=".09" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".09" height=".09" fill="var(--plan-sheet)"/><rect width=".03" height=".09" fill="var(--plan-wall)"/></pattern>
<pattern id="pl-demo" width=".1" height=".1" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width=".1" height=".1" fill="var(--plan-sheet)"/><rect width=".035" height=".1" fill="var(--st-demolish)"/></pattern>
<pattern id="pl-solid" width=".07" height=".07" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".07" height=".07" fill="var(--plan-sheet)"/><rect width=".014" height=".07" fill="var(--plan-soft)"/></pattern>
<pattern id="pl-deck" width=".2" height=".16" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2=".2" y2="0" stroke="var(--plan-ink)" stroke-opacity=".18" stroke-width="1"/><line x1="0" y1=".08" x2=".2" y2=".08" stroke="var(--plan-ink)" stroke-opacity=".18" stroke-width="1"/></pattern>
<pattern id="pl-gravel" width=".28" height=".28" patternUnits="userSpaceOnUse"><circle cx=".06" cy=".07" r=".016" fill="var(--plan-ink)" fill-opacity=".2"/><circle cx=".18" cy=".09" r=".012" fill="var(--plan-ink)" fill-opacity=".18"/><circle cx=".12" cy=".21" r=".015" fill="var(--plan-ink)" fill-opacity=".2"/><circle cx=".23" cy=".22" r=".011" fill="var(--plan-ink)" fill-opacity=".16"/></pattern>
<pattern id="pl-water" width=".6" height=".3" patternUnits="userSpaceOnUse"><path d="M0 .15 Q.15 .08 .3 .15 T.6 .15" fill="none" stroke="var(--plan-sheet)" stroke-opacity=".55" stroke-width="1.2"/></pattern>
<pattern id="pl-paving" width=".36" height=".36" patternUnits="userSpaceOnUse"><rect width=".18" height=".18" fill="none" stroke="var(--plan-ink)" stroke-opacity=".18" stroke-width=".8"/><rect x=".18" y=".18" width=".18" height=".18" fill="none" stroke="var(--plan-ink)" stroke-opacity=".18" stroke-width=".8"/></pattern>
<pattern id="pl-hedge" width=".24" height=".24" patternUnits="userSpaceOnUse"><circle cx=".07" cy=".08" r=".045" fill="#467538" fill-opacity=".35"/><circle cx=".17" cy=".16" r=".05" fill="#467538" fill-opacity=".3"/></pattern>
</defs>`;

export const PLAN_CSS = `
.pl *{vector-effect:non-scaling-stroke}
.pl text{font-family:var(--font,'Hanken Grotesk Variable',system-ui,sans-serif);fill:var(--plan-ink);paint-order:stroke;stroke:var(--plan-sheet);stroke-width:3px;stroke-linejoin:round}
.pl .rm{fill-opacity:var(--room-alpha,.46)}
.pl .rm.hot{fill-opacity:.78}
.pl .rm.new{stroke:var(--st-new);stroke-width:1.5px;stroke-dasharray:6 4}
.pl .rm.demolish{fill:url(#pl-demo);fill-opacity:.32}
.pl .rn{font-size:calc(15px / var(--k));font-weight:700;text-anchor:middle}
.pl .ra{font-size:calc(12.5px / var(--k));font-variant-numeric:tabular-nums;text-anchor:middle;fill:var(--plan-soft);transform:translateY(calc(16px / var(--k)))}
.pl .wl{fill:var(--plan-wall)}
.pl .wl.party{fill:url(#pl-party);stroke:var(--plan-wall);stroke-width:1px}
.pl .wl.new{fill:var(--st-new)}
.pl .wl.demolish{fill:url(#pl-demo);stroke:var(--st-demolish);stroke-width:1.25px;stroke-dasharray:5 3}
.pl .wg{fill:var(--plan-sheet);stroke:var(--plan-glass);stroke-width:1.25px}
.pl .wg.new{stroke:var(--st-new)}.pl .wg.demolish{stroke:var(--st-demolish)}
.pl .wm{stroke:var(--plan-glass);stroke-width:1.5px;fill:none}
.pl .dr{fill:none;stroke:var(--plan-ink);stroke-width:1.1px}
.pl .dr.new{stroke:var(--st-new)}.pl .dr.demolish{stroke:var(--st-demolish)}
.pl .ds{stroke-dasharray:6 4}
.pl .tag{fill:var(--plan-glass);stroke:none}
.pl .tag.q{fill:var(--mark)}
.pl .tt{font-size:calc(10.5px / var(--k));font-weight:700;text-anchor:middle;dominant-baseline:central;fill:var(--plan-sheet);stroke:none}
.pl .fu{fill:var(--plan-item);stroke:var(--plan-ink);stroke-width:.9px}
.pl .fd{fill:none;stroke:var(--plan-soft);stroke-width:.8px}
.pl .fg.new .fu{stroke:var(--st-new);stroke-width:1.4px}
.pl .fg.demolish .fu{stroke:var(--st-demolish);stroke-dasharray:4 3}
.pl .fu-up{fill:var(--plan-item);fill-opacity:.55;stroke:var(--plan-ink);stroke-width:.85px;stroke-dasharray:4 3}
.pl .el{fill:none;stroke:var(--mark);stroke-width:1.45px;stroke-linecap:round;stroke-linejoin:round}
.pl .el-f{fill:var(--plan-sheet);stroke:var(--mark);stroke-width:1.4px}
.pl .el-t{font-size:calc(8.5px / var(--k));font-weight:700;text-anchor:middle;dominant-baseline:central;fill:var(--mark)}
.pl .st{fill:var(--plan-sheet);fill-opacity:.7;stroke:var(--plan-ink);stroke-width:1px}
.pl .sd{fill:none;stroke:var(--plan-soft);stroke-width:.8px}
.pl .sa{fill:none;stroke:var(--plan-ink);stroke-width:1.25px}
.pl .vd{fill:var(--plan-sheet);fill-opacity:.85;stroke:var(--plan-ink);stroke-width:1px}
.pl .vx{fill:none;stroke:var(--plan-soft);stroke-width:.8px;stroke-dasharray:6 4}
.pl .gr{fill:none;stroke:var(--plan-ink);stroke-width:2px}
.pl .hr{fill:none;stroke:var(--mark);stroke-width:1.1px;stroke-dasharray:7 4;pointer-events:none}
.pl .ht{font-size:calc(10px / var(--k));font-weight:600;text-anchor:middle;fill:var(--mark);pointer-events:none}
.pl .solid{fill:url(#pl-solid);stroke:var(--plan-wall);stroke-width:1px}
.pl .dm{fill:none;stroke:var(--plan-soft);stroke-width:.9px}
.pl .dm.auto{stroke-opacity:.75}
.pl .dm.f{stroke:var(--mark);stroke-width:1.2px}
.pl .dt{font-size:calc(11px / var(--k));font-variant-numeric:tabular-nums;font-weight:550;text-anchor:middle;dominant-baseline:central}
.pl .dt.auto{fill:var(--plan-soft);font-size:calc(10.5px / var(--k))}
.pl.far .dt.in{display:none}
.pl .dt.f{fill:var(--mark);font-weight:700}
.pl .nt{font-size:calc(11.5px / var(--k));font-weight:550}
.pl .nt.f{fill:var(--mark)}
.pl .plot{fill-opacity:.28;stroke:var(--plan-soft);stroke-width:1.8px;stroke-dasharray:12 4 2 4}
.pl .plot-ghost{fill:none;stroke:var(--plan-soft);stroke-opacity:.45;stroke-width:1.2px;stroke-dasharray:8 6}
.pl .plot-lbl{font-size:calc(11px / var(--k));font-weight:600;fill:var(--plan-soft)}
.pl .zn{fill-opacity:.6;stroke:var(--plan-soft);stroke-width:1px}
.pl .zn.water{fill-opacity:.78;stroke:var(--plan-glass);stroke-width:1.6px}
.pl .zn.new{stroke:var(--st-new);stroke-width:1.5px;stroke-dasharray:6 4}
.pl .zn.demolish{fill:url(#pl-demo);fill-opacity:.35;stroke:var(--st-demolish)}
.pl .zn-pat{pointer-events:none}
.pl .coping{fill:none;stroke:var(--plan-soft);stroke-width:1px;stroke-dasharray:3 2;pointer-events:none}
.pl .wl.low-wall{fill:var(--plan-soft);fill-opacity:.48;stroke:var(--plan-wall);stroke-width:1.2px}
.pl .wl.fence{fill:var(--plan-wall);stroke:var(--plan-wall);stroke-width:1px}
.pl .wl.hedge{fill:#6a9955;fill-opacity:.78;stroke:#3f6b32;stroke-width:1.2px;stroke-dasharray:5 2}
.pl .post{fill:var(--plan-wall);stroke:var(--plan-sheet);stroke-width:.6px}
.pl .nw{fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.pl .nw-elec{stroke:var(--mark);stroke-width:1.4px;stroke-dasharray:5 4;opacity:.6}
.pl .nw-elec.on{stroke-width:2.3px;opacity:1}
.pl .nw-dot{fill:var(--mark);stroke:none;pointer-events:none}
.pl .nw-cold{stroke:#2f7fc4;stroke-width:2.2px}
.pl .nw-hot{stroke:#c4322b;stroke-width:2.2px}
.pl .nw-waste{stroke:#8a6a4a;stroke-width:4px;opacity:.75}
.pl .nw-waste.big{stroke-width:6.5px}
.pl .nw-focus{fill:color-mix(in srgb,var(--accent) 18%,transparent);stroke:var(--accent);stroke-width:2.4px;pointer-events:none}
`;

function outwardSign(w: Wall, center: Pt): number {
  const m = add(w.a, mul(wallDir(w), wallLength(w) / 2));
  const nrm = wallNormal(w);
  return (m.x - center.x) * nrm.x + (m.y - center.y) * nrm.y >= 0 ? 1 : -1;
}

export function openingMarkup(o: Opening, w: Wall, center: Pt, site: boolean): string {
  const d = wallDir(w);
  const nrm = wallNormal(w);
  const t = w.thickness / 2;
  const c = add(w.a, mul(d, o.offset));
  const s = o.flip ? -1 : 1;
  const h = o.hinge ? 1 : -1;
  const a = add(c, mul(d, -o.width / 2));
  const b = add(c, mul(d, o.width / 2));
  let out = '';
  const st = !site || o.status === 'existing' ? '' : ` ${esc(o.status)}`;
  if (isGlazedKind(o.kind)) {
    const q = [add(a, mul(nrm, t)), add(b, mul(nrm, t)), add(b, mul(nrm, -t)), add(a, mul(nrm, -t))];
    out += `<polygon class="wg${st}" points="${poly(q)}"/><path class="wm" d="M${P(a)}L${P(b)}"/>`;
    if (o.kind === 'bay-window') out += `<path class="wm" d="M${P(c)}m${n(nrm.x * t)} ${n(nrm.y * t)}L${P(add(c, mul(nrm, -t)))}"/>`;
    if (o.kind === 'french-window') {
      if (o.width <= 1.1) {
        const hinge = h < 0 ? a : b;
        const dir = -h;
        const r = o.width;
        const p1 = add(hinge, mul(nrm, s * t));
        const p2 = add(p1, mul(nrm, s * r));
        const p3 = add(add(hinge, mul(d, dir * r)), mul(nrm, s * t));
        out += `<path class="dr${st}" d="M${P(p1)}L${P(p2)}A${n(r)} ${n(r)} 0 0 ${crossSign(nrm, d, s * dir)} ${P(p3)}"/>`;
      } else {
        const r = o.width / 2;
        const p1 = add(a, mul(nrm, s * t));
        const p2 = add(p1, mul(nrm, s * r));
        const p3 = add(c, mul(nrm, s * t));
        out += `<path class="dr${st}" d="M${P(p1)}L${P(p2)}A${n(r)} ${n(r)} 0 0 ${crossSign(nrm, d, s)} ${P(p3)}"/>`;
      }
    }
  } else if (isGateKind(o.kind)) {
    const pil = 0.12;
    for (const end of [a, b]) {
      const q = [
        add(add(end, mul(d, -pil)), mul(nrm, pil)),
        add(add(end, mul(d, pil)), mul(nrm, pil)),
        add(add(end, mul(d, pil)), mul(nrm, -pil)),
        add(add(end, mul(d, -pil)), mul(nrm, -pil)),
      ];
      out += `<polygon class="post" points="${poly(q)}"/>`;
    }
    if (o.kind === 'sliding-gate') {
      const slideOff = o.width * 0.12;
      out += `<path class="dr${st}" d="M${P(add(a, mul(nrm, t * 0.5)))}L${P(add(b, mul(nrm, t * 0.5)))}"/>`;
      out += `<path class="dr${st}" stroke-width="2.2" d="M${P(add(add(a, mul(d, slideOff)), mul(nrm, -t * 0.35)))}L${P(add(add(b, mul(d, slideOff)), mul(nrm, -t * 0.35)))}"/>`;
      const arrowStart = add(add(a, mul(d, o.width * 0.2)), mul(nrm, s * (t + 0.22)));
      const arrowEnd = add(add(a, mul(d, o.width * 0.8)), mul(nrm, s * (t + 0.22)));
      out += `<path class="sa" d="M${P(arrowStart)}L${P(arrowEnd)}"/>`;
    } else {
      const leaves = o.kind === 'gate' ? ([[a, 1], [b, -1]] as [Pt, number][]) : ([[h < 0 ? a : b, -h]] as [Pt, number][]);
      const r = o.kind === 'gate' ? o.width / 2 : o.width;
      for (const [hinge, dir] of leaves) {
        const p1 = add(hinge, mul(nrm, s * t));
        const p2 = add(p1, mul(nrm, s * r));
        const p3 = add(add(hinge, mul(d, dir * r)), mul(nrm, s * t));
        out += `<path class="dr${st}" d="M${P(p1)}L${P(p2)}A${n(r)} ${n(r)} 0 0 ${crossSign(nrm, d, s * dir)} ${P(p3)}"/>`;
      }
    }
  } else if (o.kind === 'passage' || o.kind === 'garage-door') {
    out += `<path class="dr ds${st}" d="M${P(add(a, mul(nrm, t)))}L${P(add(b, mul(nrm, t)))}M${P(add(a, mul(nrm, -t)))}L${P(add(b, mul(nrm, -t)))}"/>`;
  } else if (o.kind === 'sliding-door') {
    out += `<path class="dr${st}" d="M${P(add(a, mul(nrm, t * 0.35)))}L${P(add(c, mul(d, o.width * 0.08)))}M${P(add(b, mul(nrm, -t * 0.35)))}L${P(add(c, mul(d, -o.width * 0.08)))}"/>`;
  } else {
    const leaves = o.kind === 'double-door' ? [[a, 1], [b, -1]] as [Pt, number][] : [[h < 0 ? a : b, -h]] as [Pt, number][];
    const r = o.kind === 'double-door' ? o.width / 2 : o.width;
    for (const [hinge, dir] of leaves) {
      const p1 = add(hinge, mul(nrm, s * t));
      const p2 = add(p1, mul(nrm, s * r));
      const p3 = add(add(hinge, mul(d, dir * r)), mul(nrm, s * t));
      out += `<path class="dr${st}" d="M${P(p1)}L${P(p2)}A${n(r)} ${n(r)} 0 0 ${crossSign(nrm, d, s * dir)} ${P(p3)}"/>`;
    }
  }
  if (o.tag) {
    const side = outwardSign(w, center);
    const q = add(c, mul(nrm, side * (t + 0.26)));
    out += `<circle class="tag${o.tag === '?' ? ' q' : ''}" cx="${n(q.x)}" cy="${n(q.y)}" r=".13" style="r:calc(9px / var(--k))"/><text class="tt" x="${n(q.x)}" y="${n(q.y)}">${esc(o.tag)}</text>`;
  }
  return `<g data-id="${esc(o.id)}">${out}</g>`;
}

const crossSign = (nrm: Pt, d: Pt, s: number) => ((nrm.x * d.y - nrm.y * d.x) * s > 0 ? 1 : 0);

export function dimMarkup(d: Dimension, unit: DimUnit): string {
  const { a, b } = dimPoints(d);
  const nrm = wallNormal(d);
  const dir = wallDir(d);
  const tick = 0.07;
  const tk = (p: Pt) => `M${P(add(add(p, mul(dir, -tick)), mul(nrm, tick)))}L${P(add(add(p, mul(dir, tick)), mul(nrm, -tick)))}`;
  const label = d.label ?? fmtLen(dist(d.a, d.b), unit);
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let deg = (Math.atan2(dir.y, dir.x) * 180) / Math.PI;
  if (deg > 90 || deg <= -90) deg += 180;
  const f = d.flag ? ' f' : '';
  const ext = Math.abs(d.offset) > 0.02 ? `M${P(d.a)}L${P(a)}M${P(d.b)}L${P(b)}` : '';
  return `<g data-id="${esc(d.id)}"><path class="dm${f}" d="M${P(a)}L${P(b)}${tk(a)}${tk(b)}${ext}"/><text class="dt${f}" transform="translate(${P(m)}) rotate(${n(deg)})">${esc(label)}</text></g>`;
}

/** En dessous de cette échelle (px par mètre), les cotes des cloisons recouvriraient les noms de pièces. */
export const FAR_SCALE = 45;

function hasManualDimForWall(w: Wall, dims: Dimension[]): boolean {
  const eps = 0.15;
  return dims.some(
    (d) => (dist(w.a, d.a) < eps && dist(w.b, d.b) < eps) || (dist(w.a, d.b) < eps && dist(w.b, d.a) < eps),
  );
}

function wallDimMarkup(w: Wall, center: Pt, rooms: { points: Pt[] }[], unit: DimUnit): string {
  const len = wallLength(w);
  if (len < 0.15) return '';
  const dir = wallDir(w);
  const nrm = wallNormal(w);
  const mid = add(w.a, mul(dir, len / 2));
  const free = (sign: number) => {
    const probe = add(mid, mul(nrm, sign * (w.thickness / 2 + 0.25)));
    return !rooms.some((r) => pointInPolygon(probe, r.points));
  };
  // Le terrain peut décentrer la maison : le côté sans pièce passe avant celui déduit du centre.
  const guess = outwardSign(w, center);
  const side = free(guess) ? guess : -guess;
  const outer = (w.kind === 'exterior' || w.kind === 'party') && free(side);
  let deg = (Math.atan2(dir.y, dir.x) * 180) / Math.PI;
  if (deg > 90 || deg <= -90) deg += 180;
  const label = fmtLen(len, unit);
  if (outer) {
    const off = side * (w.thickness / 2 + 0.42);
    const a = add(w.a, mul(nrm, off));
    const b = add(w.b, mul(nrm, off));
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const tick = 0.06;
    const tk = (p: Pt) => `M${P(add(add(p, mul(dir, -tick)), mul(nrm, tick)))}L${P(add(add(p, mul(dir, tick)), mul(nrm, -tick)))}`;
    const a0 = add(w.a, mul(nrm, side * (w.thickness / 2 + 0.06)));
    const b0 = add(w.b, mul(nrm, side * (w.thickness / 2 + 0.06)));
    return `<g class="auto-dim"><path class="dm auto" d="M${P(a)}L${P(b)}${tk(a)}${tk(b)}M${P(a0)}L${P(a)}M${P(b0)}L${P(b)}"/><text class="dt auto" transform="translate(${P(m)}) rotate(${n(deg)})">${esc(label)}</text></g>`;
  }
  const m = add(mid, mul(nrm, side * (w.thickness / 2 + 0.13)));
  return `<text class="dt auto${w.kind === 'fence' ? '' : ' in'}" transform="translate(${P(m)}) rotate(${n(deg)})">${esc(label)}</text>`;
}

/** Symbole d'un meuble, ou contour vu de dessus d'un objet importé. */
export function drawnItem(p: Project, i: Item): string {
  const model = i.model && p.models?.find((m) => m.id === i.model);
  if (!model) return itemSymbol(i.kind, i.w, i.d);
  const loop = (l: Pt[]) => `M${l.map((q) => `${n(q.x * i.w)} ${n(q.y * i.d)}`).join('L')}Z`;
  return `<path class="fu" fill-rule="evenodd" d="${model.outline.map(loop).join('')}"/>`;
}

/** Contenu vectoriel du plan : partagé par l'éditeur, les exports et le dossier imprimé. */
export function planMarkup(p: Project, level: string, phase: Phase, opts: MarkupOptions): string {
  return planPieces(p, level, phase, opts).join('');
}

/** Le même plan en morceaux (fonds, sol, chaque meuble, murs) : l'éditeur ne redessine que ce qui change. */
export function planPieces(p: Project, level: string, phase: Phase, opts: MarkupOptions): string[] {
  const tr = opts.tr ?? ((s: string) => s);
  // Les couleurs de chantier ne servent qu'en phase Chantier : Avant et Après restent de vrais plans.
  const site = phase === 'site';
  const mark = (status: string) => (site && status !== 'existing' ? ` ${esc(status)}` : '');
  const walls = levelWalls(p, level, phase);
  const pts = walls.flatMap((w) => [w.a, w.b]);
  const center = pts.length ? { x: bounds(pts).minX + bounds(pts).w / 2, y: bounds(pts).minY + bounds(pts).h / 2 } : { x: 0, y: 0 };
  const isGround = level === p.levels[0]?.id;
  const pieces: string[] = [];
  let s = '';
  for (const u of p.underlays) {
    if (u.level === level && u.visible) s += `<image href="${esc(u.src)}" x="${n(u.x)}" y="${n(u.y)}" width="${n(u.width)}" height="${n(u.width / u.aspect)}" opacity="${n(u.opacity)}" preserveAspectRatio="none"/>`;
  }
  if (p.plot && p.plot.points.length >= 3) {
    if (isGround) {
      const info = outdoorSurfaceInfo(p.plot.surface);
      s += `<polygon data-id="plot" class="plot" fill="${esc(info.planColor)}" points="${poly(p.plot.points)}"/>`;
    } else {
      s += `<polygon class="plot-ghost" points="${poly(p.plot.points)}"/>`;
    }
  }
  const zones = isGround
    ? [...(p.zones ?? [])]
        .filter((z) => visibleIn(z.status, phase))
        .sort((a, b) => {
          if (a.surface === 'water' && b.surface !== 'water') return 1;
          if (a.surface !== 'water' && b.surface === 'water') return -1;
          return polygonArea(b.points) - polygonArea(a.points);
        })
    : [];
  const patFor: Partial<Record<string, string>> = {
    'wood-deck': 'pl-deck',
    gravel: 'pl-gravel',
    water: 'pl-water',
    paving: 'pl-paving',
  };
  for (const z of zones) {
    const info = outdoorSurfaceInfo(z.surface);
    const cls = `zn${z.surface === 'water' ? ' water' : ''}${mark(z.status)}`;
    s += `<polygon data-id="${esc(z.id)}" class="${cls}" fill="${esc(z.color ?? info.planColor)}" points="${poly(z.points)}"/>`;
    const pat = patFor[z.surface];
    if (pat && (!site || z.status !== 'demolish')) {
      s += `<polygon class="zn-pat" fill="url(#${pat})" points="${poly(z.points)}"/>`;
    }
    if (z.surface === 'water' && z.points.length >= 3) {
      s += `<polygon class="coping" points="${poly(z.points)}"/>`;
      const a = z.points[0];
      const b = z.points[1];
      const c2 = z.points[2];
      const e = wallDir({ a, b });
      const nm = wallNormal({ a, b });
      const side = (c2.x - a.x) * nm.x + (c2.y - a.y) * nm.y >= 0 ? 1 : -1;
      for (let i = 1; i <= 3; i++) {
        const p1 = add(add(a, mul(e, 0.28 * i)), mul(nm, side * 0.1));
        const p2 = add(add(a, mul(e, 0.28 * i)), mul(nm, side * Math.min(1.1, dist(b, c2) * 0.35)));
        s += `<path class="sd" d="M${P(p1)}L${P(p2)}"/>`;
      }
    }
  }
  pieces.push(s);
  s = '';
  const rooms = p.rooms.filter((r) => r.level === level && visibleIn(r.status, phase));
  for (const r of rooms) {
    const cls = `rm${mark(r.status)}${opts.highlight === r.id ? ' hot' : ''}`;
    s += `<polygon data-id="${esc(r.id)}" class="${cls}" fill="${esc(r.color)}" points="${poly(r.points)}"/>`;
  }
  for (const r of rooms) {
    // Sous rampants : limite des 1,80 m qui comptent en loi Carrez.
    const low = headroom(p, r, r.ceiling ?? p.levels.find((l) => l.id === level)?.height ?? 2.5);
    if (!low) continue;
    s += low.length > 2 ? `<polygon class="hr" points="${poly(low)}"/>` : '';
    const top = low.length > 2 && bounds(low);
    if (top) s += `<text class="ht" x="${n(top.minX + top.w / 2)}" y="${n(top.minY)}" dy="-.4em">${n(CARREZ_HEIGHT).toFixed(2).replace('.', ',')} m</text>`;
  }
  for (const w of openWells(p, level, phase)) {
    const q = stairRect(w);
    s += `<g class="well"><polygon class="vd" points="${poly(q)}"/><path class="vx" d="M${P(q[0])}L${P(q[2])}M${P(q[1])}L${P(q[3])}"/>`;
    for (const e of wellRails(p, level, phase, w)) s += `<path class="gr" d="M${P(e.a)}L${P(e.b)}"/>`;
    s += '</g>';
  }
  for (const st of p.stairs) {
    if (st.level === level && st.view !== '3d' && visibleIn(st.status, phase)) s += `<g data-id="${esc(st.id)}" transform="translate(${n(st.x)} ${n(st.y)}) rotate(${n(st.rotation)})">${stairSymbol(st.w, st.d, st.shape, st.steps, st.flip)}</g>`;
  }
  pieces.push(s);
  s = '';
  if (opts.furniture !== false) {
    const items = p.items
      .filter((i) => i.level === level && visibleIn(i.status, phase) && !isElectrical(i.kind))
      .sort((a, b) => itemElevation(a) - itemElevation(b));
    for (const i of items) {
      pieces.push(`<g data-id="${esc(i.id)}" class="fg${mark(i.status)}" transform="translate(${n(i.x)} ${n(i.y)}) rotate(${n(i.rotation)})">${drawnItem(p, i)}</g>`);
    }
  }
  for (const w of walls) {
    const len = wallLength(w);
    const ops = wallOpenings(p, w.id, phase);
    const spans = solidSpans(len, ops);
    const extA = endExtension(w.a, w, walls);
    const extB = endExtension(w.b, w, walls);
    const kindCls =
      w.kind === 'party' || w.kind === 'low-wall' || w.kind === 'fence' || w.kind === 'hedge'
        ? !site || w.status === 'existing'
          ? ` ${w.kind}`
          : ''
        : '';
    const cls = `wl${mark(w.status)}${kindCls}`;
    const d = wallDir(w);
    const nm = wallNormal(w);
    for (const [from, to] of spans) {
      const spPts = wallPolygon(w, from, to, from < 1e-3 ? extA : 0, to > len - 1e-3 ? extB : 0);
      s += `<polygon data-id="${esc(w.id)}" class="${cls}" points="${poly(spPts)}"/>`;
      if (w.kind === 'hedge' && (!site || w.status === 'existing')) {
        s += `<polygon class="zn-pat" fill="url(#pl-hedge)" points="${poly(spPts)}"/>`;
      }
      if (w.kind === 'fence' && (!site || w.status === 'existing')) {
        const spanLen = to - from;
        const count = Math.max(1, Math.round(spanLen / 2));
        for (let k = 0; k <= count; k++) {
          const pc = add(w.a, mul(d, from + (spanLen * k) / count));
          const pr = 0.055;
          const q = [
            add(add(pc, mul(d, -pr)), mul(nm, pr)),
            add(add(pc, mul(d, pr)), mul(nm, pr)),
            add(add(pc, mul(d, pr)), mul(nm, -pr)),
            add(add(pc, mul(d, -pr)), mul(nm, -pr)),
          ];
          s += `<polygon class="post" points="${poly(q)}"/>`;
        }
      }
    }
  }
  // Liseré de couleur au pied des faces peintes ou carrelées.
  for (const w of walls) {
    if (isOutdoorWall(w.kind)) continue;
    const spans = solidSpans(wallLength(w), wallOpenings(p, w.id, phase));
    for (const side of [1, -1] as const) {
      for (const part of wallParts(w, side, rooms)) {
        const key = part.cover?.key ?? part.rest;
        if (!key || key === 'plaster') continue;
        for (const [from, to] of spans) {
          const a = Math.max(from, part.from);
          const b = Math.min(to, part.to);
          if (b - a < 0.02) continue;
          const at = (t: number, k: number) => add(add(w.a, mul(wallDir(w), t)), mul(wallNormal(w), side * (w.thickness / 2 + k)));
          s += `<polygon class="cv" fill="${esc(coverColor(key))}" points="${poly([at(a, 0), at(b, 0), at(b, 0.05), at(a, 0.05)])}"/>`;
        }
      }
    }
  }
  for (const w of walls) for (const o of wallOpenings(p, w.id, phase)) s += openingMarkup(o, w, center, site);
  if (opts.electrical !== false) {
    for (const i of p.items) {
      if (i.level === level && visibleIn(i.status, phase) && isElectrical(i.kind)) {
        s += `<g data-id="${esc(i.id)}" class="fg${mark(i.status)}" transform="translate(${n(i.x)} ${n(i.y)}) rotate(${n(i.rotation)})">${drawnItem(p, i)}</g>`;
      }
    }
  }
  if (opts.labels !== false) {
    if (isGround && p.plot && p.plot.points.length >= 3) {
      const pb = bounds(p.plot.points);
      const label = p.plot.name ? tr(p.plot.name) : tr('Parcelle');
      s += `<text class="plot-lbl" x="${n(pb.minX + 0.35)}" y="${n(pb.minY + 0.45)}">${esc(label)} · ${fmtArea(polygonArea(p.plot.points))}</text>`;
    }
    for (const z of zones) {
      if (phase === 'site' && z.status === 'demolish') continue;
      const c = centroid(z.points);
      s += `<text class="rn" x="${n(c.x)}" y="${n(c.y)}">${esc(tr(z.name))}</text><text class="ra" x="${n(c.x)}" y="${n(c.y)}">${fmtArea(polygonArea(z.points))}</text>`;
    }
    for (const r of rooms) {
      // Au chantier, une pièce supprimée laisse la parole à celle qui la remplace.
      if (phase === 'site' && r.status === 'demolish') continue;
      const c = centroid(r.points);
      s += `<text class="rn" x="${n(c.x)}" y="${n(c.y)}">${esc(tr(r.name))}</text><text class="ra" x="${n(c.x)}" y="${n(c.y)}">${fmtArea(polygonArea(r.points))}</text>`;
    }
  }
  if (opts.dims !== false) {
    const visibleDims = p.dims.filter((d) => d.level === level && (!d.only || phase === 'site' || d.only === phase));
    for (const w of walls) {
      if (!hasManualDimForWall(w, visibleDims)) s += wallDimMarkup(w, center, rooms, p.dimUnit);
    }
    for (const d of visibleDims) s += dimMarkup(d, p.dimUnit);
  }
  for (const note of p.notes) {
    if (note.level === level) s += `<text data-id="${esc(note.id)}" class="nt${note.flag ? ' f' : ''}" x="${n(note.x)}" y="${n(note.y)}">${esc(note.text)}</text>`;
  }
  pieces.push(s);
  return pieces;
}

/** Emprise dessinée d'un niveau, cotes comprises. */
export function planBounds(p: Project, level: string, phase: Phase) {
  const pts: Pt[] = [];
  for (const w of levelWalls(p, level, phase)) pts.push(w.a, w.b);
  for (const r of p.rooms) if (r.level === level) pts.push(...r.points);
  if (level === p.levels[0]?.id) {
    if (p.plot) pts.push(...p.plot.points);
    for (const z of p.zones ?? []) if (visibleIn(z.status, phase)) pts.push(...z.points);
  }
  for (const i of p.items) if (i.level === level) pts.push({ x: i.x, y: i.y });
  for (const d of p.dims) if (d.level === level) pts.push(...Object.values(dimPoints(d)));
  if (pts.length) return bounds(pts);
  // Rien n'est encore dessiné : on montre le plan importé.
  const u = p.underlays.find((x) => x.level === level && x.visible);
  return bounds(u ? rectPoints(u.x, u.y, u.width, u.width / u.aspect) : rectPoints(0, 0, 8, 6));
}

/** Couleurs du plan sur papier. */
export const SHEET_VARS = `--plan-sheet:#fff;--plan-ink:#1b2127;--plan-soft:#5d6871;--plan-wall:#1f272e;--plan-glass:#1f7f9c;--plan-item:#fbfbf9;--st-new:#157a55;--st-demolish:#c4322b;--mark:#c9480f;--font:'Hanken Grotesk',Arial,sans-serif`;

export function standaloneSvg(p: Project, level: string, phase: Phase, opts: MarkupOptions = {}, scale = 70): string {
  const b = planBounds(p, level, phase);
  const m = opts.dims ? 1.6 : 0.9;
  const x = b.minX - m;
  const y = b.minY - m;
  const w = b.w + 2 * m;
  const h = b.h + 2 * m;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(x)} ${n(y)} ${n(w)} ${n(h)}" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" class="pl${scale < FAR_SCALE ? ' far' : ''}" style="--k:${scale};${SHEET_VARS}"><style>${PLAN_CSS}</style>${PLAN_DEFS}<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="#fff"/>${planMarkup(p, level, phase, opts)}</svg>`;
}
