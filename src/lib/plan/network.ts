import { switchLinks } from '../model/electric';
import { boxCorners, dist } from '../model/geometry';
import type { Phase, Project, Pt } from '../model/types';
import type { WaterNet } from '../model/water';

const n = (v: number) => String(Math.round(v * 1000) / 1000);

/** Arcs pointillés entre chaque interrupteur et ses lampes, comme sur un plan d'électricien. */
export function wireMarkup(p: Project, level: string, phase: Phase, focus?: string): string {
  return switchLinks(p, phase)
    .filter((l) => l.from.level === level && l.to.level === level)
    .map(({ from, to }) => {
      const d = dist(from, to) || 1;
      const bend = Math.min(0.5, d * 0.18);
      const c = { x: (from.x + to.x) / 2 - ((to.y - from.y) / d) * bend, y: (from.y + to.y) / 2 + ((to.x - from.x) / d) * bend };
      const on = focus === from.id || focus === to.id;
      return `<path class="nw nw-elec${on ? ' on' : ''}" d="M${n(from.x)} ${n(from.y)}Q${n(c.x)} ${n(c.y)} ${n(to.x)} ${n(to.y)}"/><circle class="nw-dot" cx="${n(to.x)}" cy="${n(to.y)}" r="0.05"/>`;
    })
    .join('');
}

const path = (pts: Pt[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${n(q.x)} ${n(q.y)}`).join('');

/** Tuyaux : évacuations dessous, eau froide et eau chaude par-dessus. */
export function pipeMarkup(net: WaterNet): string {
  return (['waste', 'cold', 'hot'] as const)
    .flatMap((pipe) => net.runs.filter((r) => r.pipe === pipe).map((r) => `<path class="nw nw-${pipe}${(r.size ?? 0) >= 100 ? ' big' : ''}" d="${path(r.points)}"/>`))
    .join('');
}

/** Cerne les objets désignés par une ligne du panneau. */
export function focusMarkup(p: Project, level: string, ids: string[]): string {
  return p.items
    .filter((i) => i.level === level && ids.includes(i.id))
    .map((i) => `<polygon class="nw-focus" points="${boxCorners({ ...i, w: i.w + 0.16, d: i.d + 0.16 }).map((q) => `${n(q.x)},${n(q.y)}`).join(' ')}"/>`)
    .join('');
}
