import { describe, expect, it } from 'vitest';
import { computeEstimate, estimateCsv } from '../src/lib/model/estimate';
import { detectRoom, polygonArea, rectPoints, solidSpans, boxCorners } from '../src/lib/model/geometry';
import { parseProject } from '../src/lib/model/migrate';
import { addBoxedRoom, addOpening, addWall, deleteRefs, moveRef, moveRoomEdge, moveWall, moveWallEnd } from '../src/lib/model/ops';
import { blankProject, sampleFlat } from '../src/lib/model/templates';
import { emptyProject, visibleIn } from '../src/lib/model/types';
import { checkItemCollision } from '../src/lib/model/physics';
import { eraseRef, placeItem, placeOpening, placeRoom, roomOverlaps, ROOM_PRESETS, rotateRefs } from '../src/lib/model/place';
import { hitTest, snapPoint } from '../src/lib/plan/hit';
import { planMarkup, standaloneSvg } from '../src/lib/plan/markup';
import { CATALOG, catalogFinishes } from '../src/lib/model/catalog';
import { addItem } from '../src/lib/model/ops';
import { itemSymbol } from '../src/lib/plan/symbols';
import { buildItem } from '../src/lib/three/furniture';
import { Mesher } from '../src/lib/three/mesher';

describe('géométrie', () => {
  it('calcule les surfaces et les portions pleines', () => {
    expect(polygonArea(rectPoints(1, 2, 3.19, 6.06))).toBeCloseTo(19.3314, 4);
    expect(solidSpans(5, [{ offset: 2, width: 1 }])).toEqual([[0, 1.5], [2.5, 5]]);
    expect(solidSpans(2, [{ offset: 1, width: 2 }])).toEqual([]);
  });

  it('détecte une pièce fermée en déduisant les murs', () => {
    const p = emptyProject();
    const c = rectPoints(0, 0, 4, 3);
    c.forEach((a, i) => addWall(p, 'l0', a, c[(i + 1) % 4], 'exterior'));
    addWall(p, 'l0', { x: 2, y: 0 }, { x: 2, y: 3 }, 'partition');
    const room = detectRoom(p.walls, { x: 1, y: 1 })!;
    expect(room).toBeTruthy();
    expect(polygonArea(room)).toBeCloseTo((2 - 0.125 - 0.05) * (3 - 0.25), 3);
    expect(detectRoom(p.walls, { x: 9, y: 9 })).toBeNull();
  });
});

describe('édition', () => {
  it('garde les murs reliés et la pièce quand un mur bouge', () => {
    const p = emptyProject();
    const room = addBoxedRoom(p, 'l0', 'Test', 0, 0, 4, 3);
    expect(p.walls).toHaveLength(4);
    const east = p.walls.find((w) => w.a.x > 3 && w.b.x > 3)!;
    moveWall(p, east.id, { x: 0.5, y: 0 });
    expect(polygonArea(room.points)).toBeCloseTo(4.5 * 3, 3);
    const north = p.walls.find((w) => w.a.y < 0 && w.b.y < 0)!;
    expect(Math.max(north.a.x, north.b.x)).toBeCloseTo(4.55, 3);
  });

  it('réutilise un mur mitoyen entre deux pièces accolées', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'A', 0, 0, 3, 3);
    addBoxedRoom(p, 'l0', 'B', 3.1, 0, 3, 3);
    expect(p.walls).toHaveLength(7);
  });

  it('déplace un côté de pièce avec son mur et supprime les ouvertures du mur retiré', () => {
    const p = emptyProject();
    const room = addBoxedRoom(p, 'l0', 'Test', 0, 0, 4, 3);
    moveRoomEdge(p, room.id, 1, { x: 1, y: 0 });
    expect(polygonArea(p.rooms[0].points)).toBeCloseTo(15, 3);
    const wall = p.walls[0];
    addOpening(p, wall, 1, 'door');
    moveWallEnd(p, wall.id, 'a', { x: -1, y: -0.05 });
    deleteRefs(p, [{ kind: 'wall', id: wall.id }]);
    expect(p.openings).toHaveLength(0);
  });

  it('accroche aux extrémités et sélectionne ce qui est sous le pointeur', () => {
    const p = sampleFlat();
    const wall = p.walls[0];
    const s = snapPoint(p, 'l0', 'site', { x: wall.a.x + 0.03, y: wall.a.y - 0.03 }, { grid: 0.05, tolerance: 0.15 });
    expect(s.kind).toBe('end');
    expect(s.point).toEqual(wall.a);
    expect(hitTest(p, 'l0', 'site', p.items[0], 0.1)?.kind).toBe('item');
    expect(hitTest(p, 'l0', 'site', { x: 0.6, y: 1.4 }, 0.1)?.kind).toBe('room');
  });
});

describe('pose simple', () => {
  it('accole une pièce prête à la précédente en partageant le mur', () => {
    const p = emptyProject();
    const a = placeRoom(p, 'l0', 'after', ROOM_PRESETS[1], { x: 2, y: 2 }, 'new', 'exterior');
    expect(p.walls).toHaveLength(4);
    placeRoom(p, 'l0', 'after', ROOM_PRESETS[1], { x: 5.75, y: 2.1 }, 'new');
    const right = Math.max(...a.points.map((q) => q.x));
    const next = Math.min(...p.rooms[1].points.map((q) => q.x));
    expect(next - right).toBeCloseTo(0.25, 2);
    expect(p.walls).toHaveLength(7);
    expect(roomOverlaps(p, 'l0', 'after', a.points[0].x, a.points[0].y, 1, 1)).toBe(true);
  });

  it('pose une porte sur le mur voisin et adosse un meuble', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'A', 0, 0, 4, 3);
    expect(placeOpening(p, 'l0', 'after', 'door', { x: 2, y: 0.2 }, 'new')).toBeTruthy();
    expect(placeOpening(p, 'l0', 'after', 'door', { x: 20, y: 20 }, 'new')).toBeNull();
    const bed = placeItem(p, 'l0', 'after', 'bed-double', { x: 2, y: 1.3 }, 'new');
    expect(bed.y).toBeCloseTo(2.05 / 2 + 0.015, 2);
    expect(bed.rotation).toBe(0);
  });

  it('retire le neuf et marque l’existant à démolir', () => {
    const p = emptyProject();
    const room = addBoxedRoom(p, 'l0', 'A', 0, 0, 4, 3);
    const n = placeItem(p, 'l0', 'after', 'sofa', { x: 2, y: 1.5 }, 'new');
    eraseRef(p, { kind: 'item', id: n.id }, 'after');
    expect(p.items).toHaveLength(0);
    eraseRef(p, { kind: 'room', id: room.id }, 'after');
    expect(p.rooms[0].status).toBe('demolish');
  });
});

describe('chiffrage', () => {
  it('distingue le métré du plan et les postes saisis', () => {
    const p = sampleFlat();
    p.rooms[0].status = 'new';
    p.works = [{ id: 'test', lot: 'Test', label: 'Travail fictif', amount: 100, rge: true, artisan: '', funding: 'eco-ptz', state: 'quote' }];
    const e = computeEstimate(p);
    expect(e.floorArea).toBeGreaterThan(0);
    expect(e.metered).toBeGreaterThan(0);
    expect(e.total).toBe(100);
    expect(e.rge).toBe(100);
    expect(e.byFunding['eco-ptz']).toBe(100);
    expect(estimateCsv(p)).toContain('Travail fictif');
    p.works = [];
    expect(computeEstimate(p).total).toBeCloseTo(e.metered, 5);
  });

  it('applique les phases de chantier', () => {
    expect(visibleIn('new', 'before')).toBe(false);
    expect(visibleIn('demolish', 'after')).toBe(false);
    expect(visibleIn('existing', 'after')).toBe(true);
  });
});

describe('fichiers et rendu', () => {
  it('commence avec un plan vierge et un budget vide', () => {
    const p = blankProject();
    expect(p.levels).toHaveLength(1);
    expect([...p.rooms, ...p.walls, ...p.items, ...p.works]).toEqual([]);
    expect(computeEstimate(p).total).toBe(0);
  });

  it('relit un projet et refuse un fichier étranger', () => {
    const p = sampleFlat();
    expect(parseProject(JSON.stringify(p)).rooms).toHaveLength(3);
    expect(() => parseProject(JSON.stringify({ ...p, levels: [] }))).toThrow(/niveau/);
    expect(() => parseProject(JSON.stringify({ ...p, walls: null }))).toThrow(/Liste/);
    expect(() => parseProject('{')).toThrow(/JSON/);
    expect(() => parseProject('{"a":1}')).toThrow(/RenovaPlan/);
  });

  it("importe l'ancien format Slint", () => {
    const old = {
      title_fr: 'Ancien',
      levels: ['RDC'],
      walls: [{ id: 1, level: 0, x1: 0, y1: 0, x2: 4, y2: 0, thickness: 0.2, height: 2.5, load_bearing: true, status: 'existing', name: '' }],
      openings: [{ id: 2, level: 0, wall_id: 1, offset_t: 0.5, width: 0.8, height: 2, sill_height: 0, kind: 'single_door', status: 'new', flip_swing: false }],
      rooms: [{ id: 3, level: 0, name_fr: 'Salon', name_en: 'Living', x: 0, y: 0, width: 4, depth: 3, ceiling_height: 2.5, material: 'light_tile', status: 'existing' }],
      furniture: [{ id: 4, level: 0, kind: 'double_bed', label_custom: '', x: 1, y: 1, width: 1.6, depth: 2, height: 0.5, rotation_deg: 0, status: 'existing', cost: 100 }],
    };
    const p = parseProject(JSON.stringify(old));
    expect(p.walls[0].kind).toBe('bearing');
    expect(p.openings[0].offset).toBeCloseTo(2);
    expect(p.rooms[0].material).toBe('tile');
    expect(p.items[0].kind).toBe('bed-double');
  });

  it('produit un SVG exportable selon la phase', () => {
    const p = sampleFlat();
    p.rooms[2].status = 'new';
    p.rooms[2].name = 'PhaseTest';
    expect(planMarkup(p, 'l0', 'after', {})).toContain('PhaseTest');
    const svg = standaloneSvg(p, 'l0', 'before');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).not.toContain('PhaseTest');
  });

  it('modélise les 25 meubles personnels en 2D et en 3D', () => {
    const kinds = [
      'bed-perso', 'cododo', 'crate-nightstand', 'washer-perso', 'dryer-perso', 'laundry-tower', 'tv-wood-stand', 'piano-keyboard', 'kallax-2x4', 'metal-shelf',
      'baby-bed', 'kallax-4x6', 'bamboo-rack', 'changing-table', 'kids-bookcase', 'gaming-desk', 'indus-shelf-tall',
      'indus-bookcase-3', 'corner-sofa', 'tv-living-set', 'indus-shelf-light', 'wire-coffee-table', 'high-chair', 'dining-wood-set', 'bar-stool',
    ];
    for (const kind of kinds) {
      const entry = CATALOG.find((c) => c.kind === kind);
      expect(entry?.group).toBe('Mes meubles');
      expect(entry?.cost).toBe(0);
      expect(itemSymbol(kind, entry!.w, entry!.d).length).toBeGreaterThan(20);
      const p = emptyProject();
      const it = addItem(p, 'l0', kind, 1, 1);
      const m = new Mesher();
      buildItem(m, it, 0);
      expect(m.buckets.size).toBeGreaterThan(0);
    }
  });

  it('cale les meubles dans les angles et bloque le débattement de porte (façon Les Sims)', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'Chambre', 0, 0, 4, 3);
    const sofa = placeItem(p, 'l0', 'after', 'sofa', { x: 0.2, y: 0.2 }, 'new', 90);
    for (const c of boxCorners(sofa)) {
      expect(c.x).toBeGreaterThanOrEqual(0.01);
      expect(c.y).toBeGreaterThanOrEqual(0.01);
    }
    rotateRefs(p, [{ kind: 'item', id: sofa.id }], 90, 'after');
    for (const c of boxCorners(sofa)) {
      expect(c.x).toBeGreaterThanOrEqual(0.01);
      expect(c.y).toBeGreaterThanOrEqual(0.01);
    }

    const desk = placeItem(p, 'l0', 'after', 'desk', { x: 2.2, y: 1.5 }, 'new');
    const chair = placeItem(p, 'l0', 'after', 'chair', { x: 2.2, y: 1.5 }, 'new');
    expect(checkItemCollision(p, 'l0', 'after', chair, [chair.id])).toBeNull();
    const rug = placeItem(p, 'l0', 'after', 'rug', { x: 2.2, y: 1.5 }, 'new');
    expect(checkItemCollision(p, 'l0', 'after', desk, [desk.id])).toBeNull();
    void rug;

    const north = p.walls[0];
    const door = addOpening(p, north, 2, 'door', 'new', { flip: false });
    const blocker = addItem(p, 'l0', 'coffee-table', 2, 0.45, 'new');
    expect(checkItemCollision(p, 'l0', 'after', blocker, [blocker.id])?.kind).toBe('door');
    const clear = addItem(p, 'l0', 'coffee-table', 3.1, 0.8, 'new');
    expect(checkItemCollision(p, 'l0', 'after', clear, [clear.id])).toBeNull();
    void door;
  });

  it('gère les ouvertures sans chevauchement et leur sens selon le curseur', () => {
    const p = emptyProject();
    addWall(p, 'l0', { x: 0, y: 0 }, { x: 3.0, y: 0 }, 'partition');
    const o1 = placeOpening(p, 'l0', 'after', 'window', { x: 0.7, y: 0.3 }, 'new');
    expect(o1).toBeTruthy();
    expect(o1!.flip).toBe(false);
    const o2 = placeOpening(p, 'l0', 'after', 'window', { x: 0.7, y: -0.3 }, 'new');
    expect(o2).toBeTruthy();
    expect(o2!.flip).toBe(true);
    expect(Math.abs(o2!.offset - o1!.offset)).toBeGreaterThanOrEqual(o1!.width / 2 + o2!.width / 2 + 0.039);
    const prevOff = o2!.offset;
    moveRef(p, { kind: 'opening', id: o2!.id }, { x: o1!.offset - o2!.offset, y: 0 }, 'after');
    expect(Math.abs(o2!.offset - o1!.offset)).toBeGreaterThanOrEqual(o1!.width / 2 + o2!.width / 2 + 0.039);
    expect(o2!.offset).toBeGreaterThanOrEqual(prevOff - 0.5);
  });

  it('place le lave-linge et le sèche-linge dissociés côte à côte le long du mur sans chevauchement', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'Buanderie', 0, 0, 2.2, 2.2);
    const washer = placeItem(p, 'l0', 'after', 'washer-perso', { x: 0.4, y: 0.35 }, 'new');
    const dryer = placeItem(p, 'l0', 'after', 'dryer-perso', { x: 0.95, y: 0.35 }, 'new');
    for (const item of [washer, dryer]) {
      for (const c of boxCorners(item)) {
        expect(c.x).toBeGreaterThanOrEqual(0.01);
        expect(c.y).toBeGreaterThanOrEqual(0.01);
      }
    }
    expect(checkItemCollision(p, 'l0', 'after', dryer, [dryer.id])).toBeNull();
  });

  it('modélise toutes les entrées du catalogue en 2D et en 3D', () => {
    for (const entry of CATALOG) {
      expect(itemSymbol(entry.kind, entry.w, entry.d).length).toBeGreaterThan(20);
      const p = emptyProject();
      const it = addItem(p, 'l0', entry.kind, 1, 1);
      const m = new Mesher();
      buildItem(m, it, 0);
      expect(m.buckets.size).toBeGreaterThan(0);
    }
  });

  it('gère les prises, interrupteurs et éclairages sans collision et avec calque dédié', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'Cuisine', 0, 0, 4, 3);
    const north = p.walls[0];
    addOpening(p, north, 2, 'door', 'new', { flip: false });
    const bas = placeItem(p, 'l0', 'after', 'cui-bas-60', { x: 0.8, y: 0.35 }, 'new');
    const prise = placeItem(p, 'l0', 'after', 'elec-prise-plan', { x: 0.8, y: 0.08 }, 'new');
    const inter = placeItem(p, 'l0', 'after', 'elec-inter', { x: 1.5, y: 0.08 }, 'new');
    const spot = placeItem(p, 'l0', 'after', 'elec-spot', { x: 2.4, y: 1.5 }, 'new');
    const plaf = placeItem(p, 'l0', 'after', 'elec-plafonnier', { x: 1.5, y: 1.8 }, 'new');
    expect(prise.elevation).toBe(1.15);
    expect(inter.elevation).toBe(1.10);
    expect(spot.elevation).toBe(2.47);
    expect(spot.x).toBeCloseTo(2.4, 1);
    expect(plaf.y).toBeCloseTo(1.8, 1);
    expect(checkItemCollision(p, 'l0', 'after', prise, [prise.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', inter, [inter.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', bas, [bas.id])).toBeNull();
    expect(hitTest(p, 'l0', 'after', { x: prise.x, y: prise.y + 0.08 }, 0.05)?.id).toBe(prise.id);
    const onlyElec = planMarkup(p, 'l0', 'after', { furniture: false, electrical: true });
    expect(onlyElec).toContain(`data-id="${prise.id}"`);
    expect(onlyElec).not.toContain(`data-id="${bas.id}"`);
    const noElec = planMarkup(p, 'l0', 'after', { furniture: true, electrical: false });
    expect(noElec).not.toContain(`data-id="${prise.id}"`);
    expect(noElec).toContain(`data-id="${bas.id}"`);
  });

  it('superpose les meubles hauts, miroirs et parois sans collision et aimante les caissons', () => {
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'Cuisine', 0, 0, 4, 3);
    const bas1 = placeItem(p, 'l0', 'after', 'cui-bas-60', { x: 0.6, y: 0.35 }, 'new');
    const bas2 = placeItem(p, 'l0', 'after', 'cui-bas-tiroirs-80', { x: 1.25, y: 0.35 }, 'new');
    expect(checkItemCollision(p, 'l0', 'after', bas2, [bas2.id])).toBeNull();
    expect(Math.abs(bas2.x - bas1.x)).toBeCloseTo(bas1.w / 2 + bas2.w / 2 + 0.002, 2);
    const haut1 = placeItem(p, 'l0', 'after', 'cui-haut-60', { x: 0.6, y: 0.25 }, 'new');
    const haut2 = placeItem(p, 'l0', 'after', 'cui-haut-80', { x: 1.25, y: 0.25 }, 'new');
    expect(checkItemCollision(p, 'l0', 'after', haut1, [haut1.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', haut2, [haut2.id])).toBeNull();
    expect(Math.abs(haut2.x - haut1.x)).toBeCloseTo(haut1.w / 2 + haut2.w / 2 + 0.002, 2);

    const p2 = emptyProject();
    addBoxedRoom(p2, 'l0', 'SDB', 0, 0, 3, 2.5);
    const vasque = placeItem(p2, 'l0', 'after', 'sdb-vasque-80', { x: 0.8, y: 0.3 }, 'new');
    const miroir = placeItem(p2, 'l0', 'after', 'sdb-miroir-80', { x: 0.8, y: 0.1 }, 'new');
    expect(checkItemCollision(p2, 'l0', 'after', vasque, [vasque.id])).toBeNull();
    expect(checkItemCollision(p2, 'l0', 'after', miroir, [miroir.id])).toBeNull();

    const bac = placeItem(p2, 'l0', 'after', 'sdb-bac-120x90', { x: 2.2, y: 0.5 }, 'new');
    const paroi = placeItem(p2, 'l0', 'after', 'sdb-paroi-120', { x: 2.2, y: 0.1 }, 'new');
    expect(checkItemCollision(p2, 'l0', 'after', bac, [bac.id])).toBeNull();
    expect(checkItemCollision(p2, 'l0', 'after', paroi, [paroi.id])).toBeNull();
  });

  it('expose les nuanciers réels et pose plaques, hottes îlots et tapis IKEA sans collision', () => {
    for (const kind of ['ikea-kivik-3', 'cui-bas-60', 'cui-plaque-ind-4f-60', 'cui-hotte-inclinee-60', 'sdb-bac-120x90', 'elec-prise']) {
      expect(catalogFinishes(kind).length).toBeGreaterThanOrEqual(3);
    }
    const p = emptyProject();
    addBoxedRoom(p, 'l0', 'Cuisine ouverte', 0, 0, 5, 4);
    const bas = placeItem(p, 'l0', 'after', 'cui-bas-tiroirs-60', { x: 1.0, y: 0.35 }, 'new');
    const hob1 = placeItem(p, 'l0', 'after', 'cui-plaque-ind-4f-60', { x: bas.x, y: bas.y }, 'new');
    const hob2 = placeItem(p, 'l0', 'after', 'cui-plaque-gaz-4f-60', { x: bas.x, y: bas.y }, 'new');
    const ilot = placeItem(p, 'l0', 'after', 'cui-ilot-180', { x: 2.5, y: 2.0 }, 'new');
    const hob3 = placeItem(p, 'l0', 'after', 'cui-plaque-aspirante-80', { x: ilot.x, y: ilot.y }, 'new');
    const hood = placeItem(p, 'l0', 'after', 'cui-hotte-ilot-90', { x: ilot.x, y: ilot.y }, 'new');
    const rail = placeItem(p, 'l0', 'after', 'elec-rail-spots', { x: 2.5, y: 1.2 }, 'new');
    expect(checkItemCollision(p, 'l0', 'after', hob1, [hob1.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', hob2, [hob2.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', hob3, [hob3.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', hood, [hood.id])).toBeNull();
    expect(checkItemCollision(p, 'l0', 'after', rail, [rail.id])).toBeNull();

    const p2 = emptyProject();
    addBoxedRoom(p2, 'l0', 'Salon', 0, 0, 5, 4);
    const sofa = placeItem(p2, 'l0', 'after', 'ikea-kivik-3', { x: 2.5, y: 0.5 }, 'new');
    const rug = placeItem(p2, 'l0', 'after', 'ikea-stoense-tapis', { x: 2.5, y: 1.2 }, 'new');
    expect(checkItemCollision(p2, 'l0', 'after', sofa, [sofa.id])).toBeNull();
    expect(checkItemCollision(p2, 'l0', 'after', rug, [rug.id])).toBeNull();
  });
});
