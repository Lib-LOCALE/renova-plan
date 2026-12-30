import { catalogEntry } from './catalog';
import { pointInPolygon, rotatePoint } from './geometry';
import type { Item, LampTone, Phase, Project } from './types';
import { visibleIn } from './types';

/** Foyer d'une lampe : hauteur dans l'objet, décalage vers l'avant, puissance d'usage en lumens. */
interface Bulb { up: (h: number) => number; front?: (d: number) => number; lumens: number }

const LAMPS: Record<string, Bulb> = {
  'elec-applique': { up: (h) => h / 2, front: (d) => d / 2 + 0.06, lumens: 600 },
  'elec-plafonnier': { up: () => -0.06, lumens: 1500 },
  'elec-suspension': { up: () => -0.04, lumens: 1000 },
  'elec-rail-spots': { up: () => -0.04, lumens: 1200 },
  'elec-spot': { up: () => -0.05, lumens: 500 },
  'ikea-hektar-lamp': { up: (h) => h - 0.28, lumens: 900 },
  'ext-borne-lum': { up: (h) => h + 0.05, lumens: 400 },
};
/** Diffuseurs peints dans les dessins 3D : ils s'illuminent quand la lampe est allumée. */
export const DIFFUSERS = new Set(['paint:#fff4d8', 'paint:#fff2d0', 'paint:#fff4cf']);

export const TONES: Record<LampTone, { label: string; kelvin: number; color: string }> = {
  warm: { label: 'Chaude', kelvin: 2700, color: '#ffc082' },
  neutral: { label: 'Neutre', kelvin: 4000, color: '#ffe2c4' },
  cool: { label: 'Froide', kelvin: 6500, color: '#eef2ff' },
};
export const MAX_LUMENS = 5000;

export const canLight = (it: Item) => it.kind in LAMPS || !!it.light;
export const lumensOf = (it: Item) => it.light?.lumens ?? LAMPS[it.kind]?.lumens ?? 800;
export const toneOf = (it: Item): LampTone => it.light?.tone ?? 'warm';
export const isLit = (it: Item) => canLight(it) && !it.light?.off;

export interface Lamp {
  /** Lampes réunies dans ce foyer. */
  ids: string[];
  level: string;
  room?: string;
  x: number;
  y: number;
  /** Hauteur au-dessus du sol du niveau. */
  z: number;
  lumens: number;
  color: string;
}

export function lampAt(p: Project, it: Item): Lamp {
  const bulb = LAMPS[it.kind];
  const front = rotatePoint({ x: 0, y: bulb?.front?.(it.d) ?? 0 }, { x: 0, y: 0 }, it.rotation);
  // Un objet importé est plein : son foyer se place dessous s'il est suspendu, sinon juste au-dessus.
  const high = (it.elevation ?? catalogEntry(it.kind).elevation ?? 0) > 1;
  const up = bulb ? bulb.up(it.h) : high ? -0.05 : it.h + 0.05;
  const at = { x: it.x + front.x, y: it.y + front.y };
  return {
    ids: [it.id],
    level: it.level,
    room: p.rooms.find((r) => r.level === it.level && pointInPolygon(at, r.points))?.id,
    ...at,
    z: (it.elevation ?? catalogEntry(it.kind).elevation ?? 0) + up,
    lumens: lumensOf(it),
    color: TONES[toneOf(it)].color,
  };
}

/**
 * Lampes allumées, au plus `max` : la carte graphique ne suit qu'un nombre limité d'ombres.
 * Au-delà, celles d'une même pièce sont réunies en leur milieu, à puissance égale ; les pièces
 * les moins éclairées passent en dernier.
 */
export function litLamps(p: Project, phase: Phase, levels: string[], max: number): Lamp[] {
  const all = p.items.filter((it) => levels.includes(it.level) && visibleIn(it.status, phase) && isLit(it)).map((it) => lampAt(p, it));
  if (all.length <= max) return all;
  const groups = new Map<string, Lamp[]>();
  for (const l of all) {
    const key = l.room ?? l.ids[0];
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  const merged = [...groups.values()].map((g) => {
    const lumens = g.reduce((s, l) => s + l.lumens, 0);
    const mean = (f: (l: Lamp) => number) => g.reduce((s, l) => s + f(l) * l.lumens, 0) / (lumens || 1);
    const main = g.reduce((a, b) => (b.lumens > a.lumens ? b : a));
    return { ...main, ids: g.flatMap((l) => l.ids), x: mean((l) => l.x), y: mean((l) => l.y), z: mean((l) => l.z), lumens };
  });
  return merged.sort((a, b) => b.lumens - a.lumens).slice(0, max);
}
