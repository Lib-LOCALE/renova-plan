import { catalogEntry, isGateKind, itemElevation, OPENING_DEFAULTS } from '../model/catalog';
import { addBoxedRoom, addItem, addOpening, addStair, addWall, addZone, setPlot } from '../model/ops';
import { ANNEX_PRESETS, placeRoom, PLOT_PRESETS, ROOM_PRESETS, ZONE_PRESETS } from '../model/place';
import { rectPoints } from '../model/geometry';
import { coverWithRoof, riseFor } from '../model/roof';
import type { Item, Model3d, OpeningKind, RoofKind, StairShape } from '../model/types';
import { emptyProject } from '../model/types';
import { HouseScene, type SceneOptions } from './scene';

const OPTS: SceneOptions = { phase: 'after', mode: 'level', level: 'l0', cut: 1, hour: 12.9, season: 'summer', furniture: true, tint: false };
const FRAME_BUDGET = 8;
const IDLE = 30_000;
const cache = new Map<string, string>();
let queue: [string, ThumbSource | undefined][] = [];
let notify: (key: string, src: string) => void = () => {};
let busy: () => boolean = () => false;
let scene: HouseScene | null = null;
let host: HTMLDivElement | null = null;
let running = false;
let broken = false;
let idle: ReturnType<typeof setTimeout> | undefined;

/** Cotes d'un article personnel, qui remplacent celles de son modèle. */
export type ThumbSource = Pick<Item, 'kind' | 'w' | 'd' | 'h' | 'elevation' | 'color'> & { mesh?: Model3d };

function itemThumb(s: HouseScene, source: ThumbSource): string {
  const e = catalogEntry(source.kind);
  const p = emptyProject();
  const { kind, w, d, h, elevation, color, mesh } = source;
  if (mesh) p.models = [mesh];
  addItem(p, 'l0', kind, 0, 0, 'existing', { w, d, h, elevation, color, model: mesh?.id });
  const height = Math.min(h, 2.4);
  const y = itemElevation(source) + height / 2;
  const smallWall = e.mount === 'wall' && w < 0.35;
  const flat = !!e.free && h <= 0.08;
  const dir: [number, number, number] = smallWall ? [0.3, 0.25, 0.95] : flat ? [0.4, 0.9, 0.65] : [0.55, 0.5, 0.85];
  return s.capture(p, OPTS, [0, y, 0], dir, Math.max((Math.hypot(w, d, height) / 2) * 3.2, 0.24));
}

function draw(s: HouseScene, key: string, source?: ThumbSource): string {
  const [type, id] = key.split(':');
  const p = emptyProject();
  if (type === 'opening') {
    const kind = id as OpeningKind;
    const gate = isGateKind(kind);
    const len = OPENING_DEFAULTS[kind].width + (gate ? 1.6 : 1.2);
    const w = addWall(p, 'l0', { x: -len / 2, y: 0 }, { x: len / 2, y: 0 }, gate ? 'low-wall' : 'partition');
    if (!gate) w.thickness = 0.2;
    addOpening(p, w, len / 2, kind);
    return s.capture(p, { ...OPTS, mode: gate ? 'exterior' : 'level' }, [0, gate ? 0.85 : 1.15, 0], [0.32, gate ? 0.25 : 0.12, 1], Math.max(len * 1.45, 4.6));
  }
  if (type === 'annex') {
    const r = ANNEX_PRESETS.find((x) => x.id === id)!;
    placeRoom(p, 'l0', 'after', r, { x: 0, y: 0 }, 'existing', 'exterior');
    return s.capture(p, { ...OPTS, mode: 'exterior' }, [0, 1.3, 0], [0.55, 0.45, 0.9], Math.hypot(r.w, r.h) * 1.7 + 2);
  }
  if (type === 'zone') {
    const z = ZONE_PRESETS.find((x) => x.id === id)!;
    setPlot(p, rectPoints(-z.w / 2 - 1.2, -z.h / 2 - 1.2, z.w + 2.4, z.h + 2.4), 'grass');
    addZone(p, z.name, rectPoints(-z.w / 2, -z.h / 2, z.w, z.h), z.surface, 'existing', { depth: z.depth, elevation: z.elevation });
    return s.capture(p, OPTS, [0, 0, 0], [0.45, 0.78, 0.75], Math.hypot(z.w, z.h) * 1.55 + 1.5);
  }
  if (type === 'plot') {
    const pl = PLOT_PRESETS.find((x) => x.id === id)!;
    setPlot(p, rectPoints(-pl.w / 2, -pl.h / 2, pl.w, pl.h), pl.surface);
    return s.capture(p, OPTS, [0, 0, 0], [0.32, 1.1, 0.72], Math.hypot(pl.w, pl.h) * 1.4 + 2);
  }
  if (type === 'room') {
    const r = ROOM_PRESETS.find((x) => x.id === id)!;
    addBoxedRoom(p, 'l0', r.name, -r.w / 2, -r.h / 2, r.w, r.h, r.material).color = r.color;
    return s.capture(p, { ...OPTS, cut: 0.42, tint: true }, [0, 0.3, 0], [0.32, 1, 0.72], Math.hypot(r.w, r.h) * 1.75 + 1);
  }
  if (type === 'roof') {
    addBoxedRoom(p, 'l0', '', -3, -2, 6, 4, 'oak', 'existing', 'exterior');
    const roof = coverWithRoof(p, 'l0', id as RoofKind)!;
    roof.overhang = 0.35;
    if (id !== 'flat') roof.rise = riseFor(roof, id === 'shed' ? 14 : 36);
    return s.capture(p, { ...OPTS, mode: 'exterior' }, [0, 1.7, 0], [0.6, 0.42, 0.85], 14.5);
  }
  if (type === 'stair') {
    const shape = id as StairShape;
    addStair(p, 'l0', 0, 0, shape === 'straight' ? { shape, w: 2.8, d: 0.9 } : shape === 'quarter' ? { shape, w: 2.3, d: 1 } : { shape, w: 2.1, d: 1.8, steps: 15 });
    return s.capture(p, OPTS, [0, 1.1, 0], [0.45, 0.65, 0.9], 6.4);
  }
  return itemThumb(s, source ?? catalogEntry(id));
}

function release() {
  scene?.dispose();
  host?.remove();
  scene = host = null;
}

function step() {
  running = false;
  if (!queue.length) {
    idle = setTimeout(release, IDLE);
    return;
  }
  // Relire une image bloque la carte graphique : on attend la fin du geste en cours.
  if (busy()) {
    running = true;
    setTimeout(step, 200);
    return;
  }
  if (!scene) {
    host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-400px;top:0;width:176px;height:132px;pointer-events:none';
    document.body.append(host);
    try {
      scene = new HouseScene(host);
    } catch {
      // Pas de WebGL : le catalogue reste utilisable sans images.
      broken = true;
      queue = [];
      release();
      return;
    }
  }
  const until = performance.now() + FRAME_BUDGET;
  do {
    const [key, source] = queue.shift()!;
    const src = draw(scene, key, source);
    cache.set(key, src);
    notify(key, src);
  } while (queue.length && performance.now() < until);
  schedule();
}

function schedule() {
  if (running) return;
  running = true;
  requestAnimationFrame(step);
}

/** Calcule seulement les vignettes demandées, par petites touches ; une nouvelle demande passe devant. */
export function requestThumbs(wanted: [string, ThumbSource?][], onThumb: (key: string, src: string) => void, isBusy: () => boolean) {
  notify = onThumb;
  busy = isBusy;
  queue = [];
  for (const [key, source] of wanted) {
    const done = cache.get(key);
    if (done) onThumb(key, done);
    else queue.push([key, source]);
  }
  if (broken || !queue.length) return;
  clearTimeout(idle);
  schedule();
}
