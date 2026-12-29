import { describe, expect, it } from 'vitest';
import { computeEstimate, estimateCsv, lotKey, roomWallArea, setLinePrice } from '../src/lib/model/estimate';
import { clipToRect, endExtension, polygonArea, wallLength } from '../src/lib/model/geometry';
import { parseProject } from '../src/lib/model/migrate';
import { addBoxedRoom, addItem, addOpening, addRoom, addWall, removeLevel, shiftLevel, splitWall } from '../src/lib/model/ops';
import { roomOverlaps } from '../src/lib/model/place';
import { emptyProject, type Project, type WorkItem } from '../src/lib/model/types';
import { standaloneSvg } from '../src/lib/plan/markup';
import { snapPoint } from '../src/lib/plan/hit';

const work = (extra: Partial<WorkItem>): WorkItem => ({ id: 'x', lot: 'Divers', label: 'Devis', amount: 1000, rge: false, artisan: '', funding: 'none', state: 'quote', ...extra });
const line = (p: Project, key: string) => computeEstimate(p).lines.find((l) => l.key === key);

describe('murs et étages', () => {
  it('coupe un mur et garde chaque ouverture à sa place', () => {
    const p = emptyProject();
    const w = addWall(p, 'l0', { x: 0, y: 0 }, { x: 6, y: 0 });
    addOpening(p, w, 1, 'door');
    addOpening(p, w, 5, 'window');
    const second = splitWall(p, w.id, { x: 3, y: 0.1 })!;
    expect(wallLength(p.walls[0])).toBeCloseTo(3);
    expect(wallLength(second)).toBeCloseTo(3);
    expect(p.openings.map((o) => [o.wall, o.offset])).toEqual([[w.id, 1], [second.id, 2]]);
    // Les deux moitiés se touchent sans se chevaucher ; un angle droit, lui, se ferme toujours.
    expect(endExtension(second.a, second, p.walls)).toBe(0);
    const corner = addWall(p, 'l0', { x: 6, y: 0 }, { x: 6, y: 3 });
    expect(endExtension(second.b, second, p.walls)).toBeCloseTo(corner.thickness / 2);
    second.status = 'demolish';
    expect(p.walls[0].status).toBe('existing');
  });

  it('refuse de couper au ras d’un bout ou dans une ouverture', () => {
    const p = emptyProject();
    const w = addWall(p, 'l0', { x: 0, y: 0 }, { x: 4, y: 0 });
    addOpening(p, w, 2, 'door');
    expect(splitWall(p, w.id, { x: 2.2, y: 0 })).toBeNull();
    expect(splitWall(p, w.id, { x: 0.05, y: 0 })).toBeNull();
    expect(p.walls).toHaveLength(1);
  });

  it('retire et déplace un étage', () => {
    const p = emptyProject();
    p.levels.push({ id: 'l1', name: 'Étage', elevation: 2.7, height: 2.4, slab: 0.2 }, { id: 'l2', name: 'Combles', elevation: 5.3, height: 2, slab: 0.2 });
    addBoxedRoom(p, 'l1', 'Chambre', 0, 0, 3, 3);
    addOpening(p, p.walls[0], 1.5, 'window');
    shiftLevel(p, 'l2', -1);
    expect(p.levels.map((l) => l.id)).toEqual(['l0', 'l2', 'l1']);
    expect(p.levels[2].elevation).toBeCloseTo(4.9);
    removeLevel(p, 'l1');
    expect([p.levels.length, p.rooms.length, p.walls.length, p.openings.length]).toEqual([2, 0, 0, 0]);
    removeLevel(p, 'l2');
    removeLevel(p, 'l0');
    expect(p.levels.map((l) => l.id)).toEqual(['l0']);
  });
});

describe('plan', () => {
  it('laisse poser une pièce dans le creux d’un L', () => {
    const p = emptyProject();
    const L = [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 6 }, { x: 0, y: 6 }];
    addRoom(p, 'l0', 'Séjour', L);
    expect(roomOverlaps(p, 'l0', 'after', 2.5, 2.5, 3, 3)).toBe(false);
    expect(roomOverlaps(p, 'l0', 'after', 1, 1, 3, 3)).toBe(true);
    expect(polygonArea(clipToRect(L, 1, 1, 4, 4))).toBeCloseTo(5);
  });

  it('donne les lignes d’alignement', () => {
    const p = emptyProject();
    addWall(p, 'l0', { x: 0, y: 0 }, { x: 4, y: 0 });
    const s = snapPoint(p, 'l0', 'after', { x: 4.02, y: 3 }, { grid: 0.05, tolerance: 0.2 });
    expect(s.point.x).toBeCloseTo(4);
    expect(s.guides).toHaveLength(1);
  });

  it('exporte le plan dans la langue et avec les cotes demandées', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'Séjour', 0, 0, 4, 3);
    const plain = standaloneSvg(p, 'l0', 'after');
    const full = standaloneSvg(p, 'l0', 'after', { tr: (s) => (s === 'Séjour' ? 'Living room' : s), dims: true });
    expect(full).toContain('Living room');
    expect(full.length).toBeGreaterThan(plain.length);
  });
});

describe('métré de rénovation', () => {
  const flat = () => {
    const p = emptyProject();
    const r = addBoxedRoom(p, 'l0', 'Séjour', 0, 0, 5, 4);
    return { p, r };
  };

  it('compte ce qui est à refaire dans une pièce existante', () => {
    const { p, r } = flat();
    expect(computeEstimate(p).total).toBe(0);
    r.redo = { floor: true, walls: true, ceiling: true };
    expect(line(p, 'floor:oak')!.quantity).toBeCloseTo(22);
    p.budget.waste = 0;
    expect(line(p, 'floor:oak')!.quantity).toBeCloseTo(20);
    expect(line(p, 'paint')!.quantity).toBeCloseTo(45);
    expect(line(p, 'ceiling')!.quantity).toBeCloseTo(20);
  });

  it('déduit les ouvertures des peintures, des murs neufs et des démolitions', () => {
    const { p, r } = flat();
    const o = addOpening(p, p.walls[0], 2.5, 'window');
    expect(roomWallArea(p, r)).toBeCloseTo(45 - o.width * o.height);
    p.walls[0].status = 'new';
    const e = computeEstimate(p);
    expect(e.newWallArea).toBeCloseTo(wallLength(p.walls[0]) * 2.5 - o.width * o.height);
    o.status = 'demolish';
    expect(roomWallArea(p, r)).toBeCloseTo(45);
  });

  it('un devis remplace sa ligne ou tout son lot', () => {
    const { p, r } = flat();
    r.redo = { floor: true, walls: true };
    const all = computeEstimate(p).metered;
    const floor = line(p, 'floor:oak')!.total;
    p.works = [work({ covers: 'floor:oak' })];
    expect(computeEstimate(p).total).toBeCloseTo(1000 + all - floor);
    expect(line(p, 'floor:oak')!.covered).toBe(true);
    p.works = [work({ covers: lotKey('Peinture') })];
    expect(computeEstimate(p).total).toBeCloseTo(1000 + floor);
  });

  it('change les prix et détaille la TVA comprise', () => {
    const { p, r } = flat();
    r.redo = { floor: true };
    p.budget.waste = 0;
    setLinePrice(p, line(p, 'floor:oak')!, 110);
    addItem(p, 'l0', 'sofa', 1, 1, 'new', { cost: 1200 });
    const sofa = computeEstimate(p).lines.find((l) => l.lot === 'Équipement')!;
    setLinePrice(p, sofa, 600);
    expect(p.items[0].cost).toBe(600);
    p.works = [work({ amount: 1055, vat: 5.5 })];
    const e = computeEstimate(p);
    expect(e.total).toBeCloseTo(2200 + 600 + 1055);
    expect(e.byVat.map((v) => [v.rate, Math.round(v.tax)])).toEqual([[5.5, 55], [10, 200], [20, 100]]);
    expect(estimateCsv(p)).toContain('TVA %');
  });

  it('garde le total des projets enregistrés avant', () => {
    const { p, r } = flat();
    r.status = 'new';
    p.works = [work({})];
    const { budget: _, ...old } = p;
    expect(computeEstimate(parseProject(JSON.stringify(old))).total).toBe(1000);
    expect(parseProject(JSON.stringify(p)).budget.plan).toBe(true);
  });
});
