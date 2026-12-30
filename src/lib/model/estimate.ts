import { catalogEntry, isGateKind, isGlazedKind, isOutdoorWall, MATERIALS, OUTDOOR_SURFACES } from './catalog';
import { roomCoverAreas, textureOf, WALL_COVERS } from './covers';
import { lerp, polygonArea, polygonPerimeter, projectOnWall, wallLength } from './geometry';
import { areaUnder, carrezArea as carrezOf, ceilingPans, roofArea, roofOver, roofPlanes, roomSlopes } from './roof';
import type { DimUnit, Funding, OutdoorSurface, Prices, Project, Room } from './types';

export interface EstimateLine {
  /** Identifie la ligne pour changer son prix ou la remplacer par un devis. */
  key: string;
  /** Un devis la remplace : elle ne compte plus dans le total. */
  covered: boolean;
  vat: number;
  lot: string;
  label: string;
  quantity: number;
  unit: string;
  price: number;
  total: number;
}

export interface Estimate {
  floorArea: number;
  carrezArea: number;
  plotArea: number;
  outdoorArea: number;
  demolishLength: number;
  demolishArea: number;
  demolishVolume: number;
  newWallLength: number;
  newWallArea: number;
  paintArea: number;
  lines: EstimateLine[];
  metered: number;
  /** Part du métré qui entre dans le total. */
  planned: number;
  works: number;
  /** TVA comprise dans le total, par taux. */
  byVat: { rate: number; tax: number }[];
  tax: number;
  rge: number;
  byFunding: Record<Funding, number>;
  byLot: { lot: string; total: number }[];
  total: number;
}

export const levelHeight = (p: Project, id: string) => p.levels.find((l) => l.id === id)?.height ?? 2.5;

export const lotKey = (lot: string) => `lot:${lot}`;

/** Ce qui est à refaire dans une pièce. */
export function roomWorks(r: Room) {
  const fresh = r.status === 'new';
  return { floor: fresh, walls: fresh, ceiling: false, ...r.redo };
}

/** Murs à peindre d'une pièce, portes et fenêtres déduites. */
export function roomWallArea(p: Project, r: Room): number {
  const ceiling = r.ceiling ?? levelHeight(p, r.level);
  const edges = r.points.map((a, i) => ({ a, b: r.points[(i + 1) % r.points.length] }));
  const slopes = roomSlopes(p, r, ceiling);
  let area = slopes.length ? edges.reduce((s, e) => s + areaUnder(slopes, e.a, e.b, 0, ceiling), 0) : polygonPerimeter(r.points) * ceiling;
  for (const o of p.openings) {
    if (o.status === 'demolish') continue;
    const w = p.walls.find((x) => x.id === o.wall);
    if (!w || w.level !== r.level || w.status === 'demolish' || isOutdoorWall(w.kind)) continue;
    const at = lerp(w.a, w.b, o.offset / (wallLength(w) || 1));
    if (edges.some((e) => projectOnWall(e, at).distance <= w.thickness / 2 + 0.05)) area -= o.width * Math.max(0, Math.min(o.height, ceiling - o.sill));
  }
  return Math.max(0, area);
}

/** Change un prix du métré : le même prix vaut partout où il sert. */
export function setLinePrice(p: Project, line: Pick<EstimateLine, 'key' | 'label' | 'price'>, price: number) {
  const [group, id] = line.key.split(':');
  if (group === 'floor') p.prices.flooring[id as Room['material']] = price;
  else if (group === 'outdoor') p.prices.outdoor[id as OutdoorSurface] = price;
  else if (group === 'item') {
    for (const i of p.items) if (i.status === 'new' && itemLabel(i) === line.label && (i.cost ?? catalogEntry(i.kind).cost) === line.price) i.cost = price;
  } else if (group === 'wall') p.prices.walls[id] = price;
  else if (group === 'tex') {
    const x = p.textures?.find((e) => e.id === id);
    if (x) x.price = price;
  } else p.prices[group as Exclude<keyof Prices, 'flooring' | 'outdoor' | 'walls'>] = price;
}

function itemLabel(i: Project['items'][number]) {
  const e = catalogEntry(i.kind);
  return i.label || `${e.label}${e.note && !e.label.includes(e.note) ? ` (${e.note})` : ''}`;
}

/** Quantitatifs tirés du plan et devis saisis à la main, sans double compte. */
export function computeEstimate(p: Project): Estimate {
  const lines: EstimateLine[] = [];
  const covers = new Set(p.works.map((w) => w.covers).filter(Boolean));
  const push = (key: string, lot: string, label: string, quantity: number, unit: string, price: number) => {
    if (quantity <= 0.0001) return;
    // Travaux du logement au taux du budget ; achats et jardin au taux normal.
    const vat = lot === 'Équipement' || lot === 'Extérieurs' ? 20 : p.budget.vat;
    lines.push({ key, covered: covers.has(key) || covers.has(lotKey(lot)), vat, lot, label, quantity, unit, price, total: quantity * price });
  };
  let floorArea = 0;
  let carrezArea = 0;
  let paintArea = 0;
  let ceilingArea = 0;
  const floors = new Map<string, number>();
  const wallCovers = new Map<string, number>();
  const textures = new Map<string, number>();
  const addTo = (m: Map<string, number>, key: string, area: number) => m.set(key, (m.get(key) ?? 0) + area);
  for (const r of p.rooms) {
    if (r.status === 'demolish') continue;
    const area = polygonArea(r.points);
    const ceiling = r.ceiling ?? levelHeight(p, r.level);
    floorArea += area;
    carrezArea += carrezOf(p, r, ceiling);
    const todo = roomWorks(r);
    const floorTex = r.floorTexture && p.textures?.find((x) => x.id === r.floorTexture);
    if (todo.floor) floorTex ? addTo(textures, floorTex.id, area) : addTo(floors, r.material, area);
    if (todo.walls) {
      for (const [key, a] of roomCoverAreas(p, r, roomWallArea(p, r), ceiling)) {
        const tex = textureOf(p, key);
        if (key === 'paint' || (key.startsWith('tex:') && !tex)) paintArea += a;
        else if (tex) addTo(textures, tex.id, a);
        else addTo(wallCovers, key, a);
      }
    }
    if (todo.ceiling) ceilingArea += ceilingPans(p, r, ceiling).reduce((s, x) => s + polygonArea(x.points) * Math.hypot(1, x.plane.a, x.plane.b), 0);
  }
  let demolishLength = 0;
  let demolishArea = 0;
  let demolishVolume = 0;
  let newWallLength = 0;
  let newWallArea = 0;
  let newBearingArea = 0;
  let lowWallLength = 0;
  let fenceLength = 0;
  let hedgeLength = 0;
  for (const w of p.walls) {
    const len = wallLength(w);
    if (isOutdoorWall(w.kind)) {
      if (w.status === 'new') {
        if (w.kind === 'low-wall') lowWallLength += len;
        else if (w.kind === 'fence') fenceLength += len;
        else if (w.kind === 'hedge') hedgeLength += len;
      }
      continue;
    }
    const height = w.height ?? levelHeight(p, w.level);
    const other = w.status === 'demolish' ? 'new' : 'demolish';
    const holes = p.openings.filter((o) => o.wall === w.id && o.status !== other);
    const roof = roofOver(p, w.level, [w.a, w.b]);
    const area = Math.max(0, areaUnder(roof ? roofPlanes(p, roof) : [], w.a, w.b, 0, height) - holes.reduce((s, o) => s + o.width * Math.max(0, Math.min(o.height, height - o.sill)), 0));
    if (w.status === 'demolish') {
      demolishLength += len;
      demolishArea += area;
      demolishVolume += area * w.thickness;
    } else if (w.status === 'new') {
      newWallLength += len;
      newWallArea += area;
      if (w.kind !== 'partition') newBearingArea += area;
    }
  }
  push('demolishWall', 'Démolition', 'Dépose de murs et cloisons', demolishArea, 'm²', p.prices.demolishWall);
  push('newBearing', 'Gros œuvre', 'Murs neufs', newBearingArea, 'm²', p.prices.newBearing);
  push('newPartition', 'Plâtrerie', 'Cloisons neuves', newWallArea - newBearingArea, 'm²', p.prices.newPartition);
  for (const m of MATERIALS) push(`floor:${m.id}`, 'Sols', m.label, (floors.get(m.id) ?? 0) * (1 + p.budget.waste / 100), 'm²', p.prices.flooring[m.id]);
  const waste = 1 + p.budget.waste / 100;
  for (const c of WALL_COVERS) push(`wall:${c.id}`, 'Revêtements muraux', c.label, (wallCovers.get(c.id) ?? 0) * waste, 'm²', p.prices.walls[c.id]);
  for (const x of p.textures ?? []) push(`tex:${x.id}`, 'Revêtements personnels', x.name, (textures.get(x.id) ?? 0) * waste, 'm²', x.price);
  push('paint', 'Peinture', 'Peinture des murs', paintArea, 'm²', p.prices.paint);
  push('ceiling', 'Peinture', 'Peinture des plafonds', ceilingArea, 'm²', p.prices.ceiling);
  const doors = p.openings.filter((o) => o.status === 'new' && !isGlazedKind(o.kind) && !isGateKind(o.kind)).length;
  const windows = p.openings.filter((o) => o.status === 'new' && isGlazedKind(o.kind)).length;
  push('door', 'Menuiseries', 'Portes neuves', doors, 'u', p.prices.door);
  push('window', 'Menuiseries', 'Fenêtres neuves', windows, 'u', p.prices.window);
  push('roofing', 'Toiture', 'Couverture à refaire', p.roofs.filter((r) => r.redo).reduce((s, r) => s + roofArea(p, r), 0) * waste, 'm²', p.prices.roofing);
  push('lowWall', 'Extérieurs', 'Murettes neuves', lowWallLength, 'ml', p.prices.lowWall);
  push('fence', 'Extérieurs', 'Clôtures neuves', fenceLength, 'ml', p.prices.fence);
  push('hedge', 'Extérieurs', 'Haies plantées', hedgeLength, 'ml', p.prices.hedge);
  const gates = p.openings.filter((o) => o.status === 'new' && o.kind === 'gate').length;
  const slidingGates = p.openings.filter((o) => o.status === 'new' && o.kind === 'sliding-gate').length;
  const wickets = p.openings.filter((o) => o.status === 'new' && o.kind === 'wicket').length;
  push('gate', 'Extérieurs', 'Portails battants', gates, 'u', p.prices.gate);
  push('slidingGate', 'Extérieurs', 'Portails coulissants', slidingGates, 'u', p.prices.slidingGate);
  push('wicket', 'Extérieurs', 'Portillons', wickets, 'u', p.prices.wicket);
  let outdoorArea = 0;
  const outdoorBySurface = new Map<OutdoorSurface, number>();
  for (const z of p.zones ?? []) {
    if (z.status === 'demolish') continue;
    const area = polygonArea(z.points);
    outdoorArea += area;
    if (z.status === 'new') outdoorBySurface.set(z.surface, (outdoorBySurface.get(z.surface) ?? 0) + area);
  }
  for (const s of OUTDOOR_SURFACES) push(`outdoor:${s.id}`, 'Extérieurs', s.label, outdoorBySurface.get(s.id) ?? 0, 'm²', p.prices.outdoor[s.id]);
  const plotArea = p.plot ? polygonArea(p.plot.points) : 0;
  const bought = new Map<string, { label: string; price: number; count: number; lot: string }>();
  for (const i of p.items) {
    const e = catalogEntry(i.kind);
    const price = i.cost ?? e.cost;
    if (i.status !== 'new' || price <= 0) continue;
    const label = itemLabel(i);
    const key = `${label}|${price}`;
    const line = bought.get(key);
    if (line) line.count++;
    else bought.set(key, { label, price, count: 1, lot: e.lot ?? 'Équipement' });
  }
  for (const b of bought.values()) push(`item:${b.label}|${b.price}`, b.lot, b.label, b.count, 'u', b.price);
  const metered = lines.reduce((s, l) => s + l.total, 0);
  const byFunding: Record<Funding, number> = { 'eco-ptz': 0, bank: 0, cash: 0, aid: 0, none: 0 };
  const planned = p.works.length && !p.budget.plan ? 0 : lines.reduce((s, l) => s + (l.covered ? 0 : l.total), 0);
  const taxes = new Map<number, number>();
  const addTax = (rate: number, ttc: number) => ttc && taxes.set(rate, (taxes.get(rate) ?? 0) + (ttc * rate) / (100 + rate));
  if (planned) for (const l of lines) if (!l.covered) addTax(l.vat, l.total);
  const lots = new Map<string, number>();
  let works = 0;
  let rge = 0;
  for (const w of p.works) {
    works += w.amount;
    addTax(w.vat ?? p.budget.vat, w.amount);
    if (w.rge) rge += w.amount;
    byFunding[w.funding] += w.amount;
    lots.set(w.lot, (lots.get(w.lot) ?? 0) + w.amount);
  }
  return {
    floorArea,
    carrezArea,
    plotArea,
    outdoorArea,
    demolishLength,
    demolishArea,
    demolishVolume,
    newWallLength,
    newWallArea,
    paintArea,
    lines,
    metered,
    planned,
    works,
    byVat: [...taxes].map(([rate, tax]) => ({ rate, tax })).sort((a, b) => a.rate - b.rate),
    tax: [...taxes.values()].reduce((s, v) => s + v, 0),
    rge,
    byFunding,
    byLot: [...lots].map(([lot, total]) => ({ lot, total })).sort((a, b) => b.total - a.total),
    total: works + planned,
  };
}

const num = (v: number, digits: number) => v.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const fmtEur = (v: number) => `${Math.round(v).toLocaleString('fr-FR')} €`;
export const fmtArea = (v: number) => `${num(v, 1)} m²`;
export const fmtLen = (v: number, unit: DimUnit = 'm') => (unit === 'ft' ? fmtFeet(v) : unit === 'cm' ? `${Math.round(v * 100)}` : `${num(v, 2)} m`);

/** Mètres en pieds et pouces, au demi-pouce : 3,2 m → 10' 6". */
export function fmtFeet(v: number): string {
  const half = Math.round((Math.abs(v) / 0.0254) * 2);
  const feet = Math.floor(half / 24);
  const inches = Math.floor((half % 24) / 2);
  return `${v < 0 && half ? '-' : ''}${feet ? `${feet}' ` : ''}${inches}${half % 2 ? '½' : ''}"`;
}

/** Longueur tapée au clavier, en mètres : « 3,2 » selon l'unité, ou 10'6, 10' 6 1/2", 6". Rien si ce n'est pas une longueur. */
export function parseLen(text: string, unit: DimUnit = 'm'): number | undefined {
  const s = text.trim().replaceAll(',', '.').replace('½', ' 1/2').replaceAll('’', "'").replaceAll('″', '"').replaceAll('′', "'");
  if (unit !== 'ft') {
    const v = Number(s);
    return s && Number.isFinite(v) ? (unit === 'cm' ? v / 100 : v) : undefined;
  }
  const m = s.match(/^(-)?\s*(?:(\d+(?:\.\d+)?|\.\d+)\s*(?:'|$))?\s*(?:(\d+(?:\.\d+)?)(?!\s*\/))?\s*(?:(\d+)\s*\/\s*(\d+))?\s*"?$/);
  if (!m || (!m[2] && !m[3] && !m[4]) || m[5] === '0') return undefined;
  const inches = +(m[2] ?? 0) * 12 + +(m[3] ?? 0) + (m[4] ? +m[4] / +m[5] : 0);
  return (m[1] ? -1 : 1) * inches * 0.0254;
}

export function estimateCsv(p: Project): string {
  const e = computeEstimate(p);
  const q = (s: string) => `"${s.replaceAll('"', '""')}"`;
  const rows = [['Source', 'Lot', 'Poste', 'Quantité', 'Unité', 'Prix unitaire', 'Total', 'RGE', 'Artisan', 'Financement', 'État', 'TVA %', 'Compté dans le total'].map(q).join(';')];
  for (const l of e.lines) rows.push([q('Plan'), q(l.lot), q(l.label), num(l.quantity, 2), l.unit, num(l.price, 2), num(l.total, 2), '', '', '', '', num(l.vat, 1), l.covered || !e.planned ? 'non' : 'oui'].join(';'));
  for (const w of p.works) rows.push([q('Poste'), q(w.lot), q(w.label), '1', 'forfait', num(w.amount, 2), num(w.amount, 2), w.rge ? 'oui' : 'non', q(w.artisan), w.funding, w.state, num(w.vat ?? p.budget.vat, 1), 'oui'].join(';'));
  return `﻿${rows.join('\r\n')}\r\n`;
}
