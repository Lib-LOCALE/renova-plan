import { describe, expect, it } from 'vitest';
import { polygonArea } from '../src/lib/model/geometry';
import { addBoxedRoom } from '../src/lib/model/ops';
import { alignRoofWindow, areaUnder, carrezArea, ceilingPans, comfortStair, coverWithRoof, headroom, openWells, planeAt, riseFor, roofArea, roofPans, roofPitch, roofPlanes, roofWindow, stairSteps, wellRails } from '../src/lib/model/roof';
import { blankProject } from '../src/lib/model/templates';
import type { Item, RoofKind, Stair } from '../src/lib/model/types';

/** Maison de 8 × 6 m d'une seule pièce. */
function house(kind: RoofKind = 'gable') {
  const p = blankProject();
  const level = p.levels[0];
  addBoxedRoom(p, level.id, 'Combles', 0, 0, 8, 6, 'oak');
  const roof = coverWithRoof(p, level.id, kind)!;
  return { p, level, roof, room: p.rooms[0] };
}
const stair = (o: Partial<Stair> = {}): Stair => ({ id: 's', level: 'l0', x: 4, y: 3, w: 3, d: 0.9, rotation: 0, shape: 'straight', steps: 16, status: 'existing', view: 'both', ...o }) as Stair;

describe('toits', () => {
  it.each([['gable', 2], ['hip', 4], ['shed', 1], ['flat', 1]] as const)('%s : %i pans qui couvrent toute l’emprise', (kind, n) => {
    const { p, roof } = house(kind);
    const pans = roofPans(p, roof);
    expect(pans).toHaveLength(n);
    const flat = pans.reduce((s, x) => s + polygonArea(x.points), 0);
    expect(flat).toBeCloseTo((roof.w + 2 * roof.overhang) * (roof.d + 2 * roof.overhang), 4);
    expect(roofArea(p, roof)).toBeCloseTo(flat / Math.cos((roofPitch(roof) * Math.PI) / 180), 4);
  });

  it('règle la pente en degrés et le côté bas', () => {
    const { p, roof } = house('shed');
    roof.rise = riseFor(roof, 20);
    expect(roofPitch(roof)).toBeCloseTo(20, 6);
    const low = roofPlanes(p, roof)[0];
    roof.flip = !roof.flip;
    const high = roofPlanes(p, roof)[0];
    expect(Math.sign(low.b)).toBe(-Math.sign(high.b));
  });

  it('change la forme du toit en place au lieu d’en empiler un', () => {
    const { p, level, roof } = house('flat');
    expect(coverWithRoof(p, level.id, 'hip')).toBe(roof);
    expect(p.roofs).toHaveLength(1);
    expect(roofPitch(roof)).toBeCloseTo(30, 4);
    expect(coverWithRoof(blankProject(), level.id, 'hip')).toBeNull();
  });

  it('tourne la fenêtre de toit dans la pente', () => {
    const { p, level } = house('gable');
    const it = { kind: 'roof-window', level: level.id, x: 4, y: 1, w: 0.78, d: 0.98, rotation: 45 } as Item;
    alignRoofWindow(p, it);
    expect(it.rotation % 180).toBe(0);
    const north = it.rotation;
    it.y = 5;
    alignRoofWindow(p, it);
    expect(Math.abs(it.rotation - north)).toBe(180);
    const pts = roofWindow(p, it)!.points;
    expect(polygonArea(pts)).toBeLessThan(0.78 * 0.98);
    expect(roofWindow(p, { ...it, x: 40 })).toBeNull();
  });
});

describe('combles', () => {
  it('laisse le plafond plat quand le toit est posé au-dessus', () => {
    const { p, room, level } = house();
    expect(ceilingPans(p, room, level.height)).toHaveLength(1);
    expect(headroom(p, room, level.height)).toBeNull();
    expect(carrezArea(p, room, level.height)).toBeCloseTo(polygonArea(room.points), 4);
  });

  it('retire du Carrez ce qui passe sous 1,80 m', () => {
    const { p, room, roof, level } = house();
    roof.overhang = 0;
    roof.base = 0.8;
    roof.rise = roof.d / 2; // 45° : 1,80 m à 1 m du bord
    const b = room.points.map((q) => q.y);
    const depth = Math.min(roof.y + roof.d - 1, Math.max(...b)) - Math.max(roof.y + 1, Math.min(...b));
    const xs = room.points.map((q) => q.x);
    expect(carrezArea(p, room, level.height)).toBeCloseTo(depth * (Math.max(...xs) - Math.min(...xs)), 4);
    expect(headroom(p, room, level.height)).not.toBeNull();
    const pans = ceilingPans(p, room, level.height);
    expect(pans).toHaveLength(3);
    expect(pans.reduce((s, x) => s + polygonArea(x.points), 0)).toBeCloseTo(polygonArea(room.points), 4);
  });

  it('mesure un pignon et un mur bas sous les pans', () => {
    const { p, roof } = house();
    roof.overhang = 0;
    roof.base = 1;
    roof.rise = 2;
    const planes = roofPlanes(p, roof);
    const a = { x: roof.x, y: roof.y };
    const end = { x: roof.x, y: roof.y + roof.d };
    expect(planeAt(planes[0], a)).toBeCloseTo(1);
    expect(areaUnder(planes, a, end, 0, 9)).toBeCloseTo(roof.d * 2, 6);
    expect(areaUnder(planes, a, { x: roof.x + 4, y: roof.y }, 0, 9)).toBeCloseTo(4, 6);
    expect(areaUnder([], a, end, 0, 2.5)).toBeCloseTo(roof.d * 2.5, 6);
  });
});

describe('escaliers', () => {
  it('perce l’étage du dessus et le protège', () => {
    const { p, level } = house();
    p.levels.push({ ...level, id: 'l1', name: 'Étage' });
    addBoxedRoom(p, 'l1', 'Palier', 0, 0, 8, 6, 'oak');
    const s = stair({ level: level.id });
    p.stairs.push(s);
    expect(openWells(p, 'l1', 'after')).toEqual([s]);
    expect(openWells(p, level.id, 'after')).toEqual([]);
    expect(wellRails(p, 'l1', 'after', s)).toHaveLength(3);
    const room = p.rooms.find((r) => r.level === 'l1')!;
    expect(carrezArea(p, room, 2.5)).toBeCloseTo(polygonArea(room.points) - 2.7, 4);
    s.guard = false;
    expect(wellRails(p, 'l1', 'after', s)).toEqual([]);
    s.well = false;
    expect(openWells(p, 'l1', 'after')).toEqual([]);
  });

  it.each(['straight', 'quarter', 'half'] as const)('règle un escalier %s au confort de Blondel', (shape) => {
    const l = { height: 2.5, slab: 0.25 };
    const s = stair({ shape, w: 2, d: shape === 'half' ? 1.8 : 0.9, steps: 10 });
    expect(stairSteps(l, s).ok).toBe(false);
    comfortStair(l, s);
    expect(stairSteps(l, s).ok).toBe(true);
  });
});
