import { describe, expect, it } from 'vitest';
import { CATALOG, catalogEntry, itemElevation, shapeOf } from '../src/lib/model/catalog';
import { computeEstimate } from '../src/lib/model/estimate';
import { addItem } from '../src/lib/model/ops';
import { checkItemCollision } from '../src/lib/model/physics';
import { duplicateBeside, placeItem } from '../src/lib/model/place';
import { emptyProject, uid } from '../src/lib/model/types';
import { planPieces } from '../src/lib/plan/markup';
import { itemSymbol } from '../src/lib/plan/symbols';
import { EN } from '../src/lib/state/i18n-en';
import { buildItem } from '../src/lib/three/furniture';
import { Mesher } from '../src/lib/three/mesher';

function bounds(kind: string) {
  const e = catalogEntry(kind);
  const m = new Mesher();
  buildItem(m, { id: 'i', level: 'l0', kind, x: 0, y: 0, w: e.w, d: e.d, h: e.h, rotation: 0, status: 'new', color: e.color, cost: 0 }, 0);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const c of m.bake('i')) c.pos.forEach((v, n) => {
    min[n % 3] = Math.min(min[n % 3], v);
    max[n % 3] = Math.max(max[n % 3], v);
  });
  return { min, max };
}

describe('catalogue', () => {
  it('donne à chaque article un identifiant unique et une forme existante', () => {
    expect(new Set(CATALOG.map((c) => c.kind)).size).toBe(CATALOG.length);
    const kinds = new Set(CATALOG.map((c) => c.kind));
    for (const c of CATALOG) if (c.shape && !c.shape.startsWith('x-')) expect(kinds.has(c.shape), c.kind).toBe(true);
  });

  it.each(CATALOG.filter((c) => c.shape).map((c) => c.kind))('dessine %s en 2D et en 3D à ses cotes', (kind) => {
    const e = catalogEntry(kind);
    const svg = itemSymbol(kind, e.w, e.d);
    expect(svg.length).toBeGreaterThan(20);
    expect(svg).not.toMatch(/NaN|undefined/);
    const { min, max } = bounds(kind);
    const base = itemElevation(e);
    // Poignées, robinets et tuyaux peuvent déborder un peu ; le volume doit rester celui annoncé.
    expect(max[0] - min[0]).toBeGreaterThan(e.w * 0.9);
    expect(max[0] - min[0]).toBeLessThan(e.w + 0.08);
    expect(max[2] - min[2]).toBeGreaterThan(e.d * 0.8);
    expect(max[2] - min[2]).toBeLessThan(e.d + 0.12);
    expect(min[1]).toBeGreaterThan(base - 0.25);
    expect(max[1]).toBeGreaterThan(base + e.h * 0.9);
  });

  it('traduit tous les libellés du nouveau catalogue', () => {
    const missing = CATALOG.filter((c) => c.shape || c.kind === 'custom' || c.group === 'Jardin').flatMap((c) => [c.label, c.sub ?? c.label]).filter((x) => !(x in EN));
    expect([...new Set(missing)]).toEqual([]);
  });

  it.each(CATALOG.filter((c) => c.group === 'Jardin').map((c) => c.kind))('dessine l’article jardin %s en 2D et 3D à ses cotes', (kind) => {
    const e = catalogEntry(kind);
    const svg = itemSymbol(kind, e.w, e.d);
    expect(svg.length).toBeGreaterThan(20);
    expect(svg).not.toMatch(/NaN|undefined/);
    const { min, max } = bounds(kind);
    expect(max[0] - min[0]).toBeGreaterThan(e.w * 0.9);
    expect(max[0] - min[0]).toBeLessThan(e.w + 0.08);
    expect(max[2] - min[2]).toBeGreaterThan(e.d * 0.8);
    expect(max[2] - min[2]).toBeLessThan(e.d + 0.12);
    expect(min[1]).toBeGreaterThan(-0.25);
    expect(max[1]).toBeGreaterThan(e.h * 0.9);
  });

  it('remplace un article inconnu par un article sur mesure', () => {
    expect(catalogEntry('version-future').kind).toBe('custom');
    expect(shapeOf('version-future')).toBe('version-future');
  });
});

describe('pose', () => {
  it('ne redessine que le meuble déplacé', () => {
    const p = emptyProject();
    for (let i = 0; i < 5; i++) addItem(p, 'l0', 'metod-bas-60', i, 0, 'new');
    const before = planPieces(p, 'l0', 'after', {});
    p.items[2].x += 0.3;
    const after = planPieces(p, 'l0', 'after', {});
    expect(after.filter((s, i) => s !== before[i])).toHaveLength(1);
  });

  it('pose l’évier à la hauteur du meuble du dessous', () => {
    const p = emptyProject();
    addItem(p, 'l0', 'metod-evier-80', 2, 2, 'new', { rotation: 0 });
    expect(placeItem(p, 'l0', 'after', 'evier-1b-76', { x: 2, y: 2 }, 'new', 0, { free: true }).elevation).toBeCloseTo(0.91);
  });

  it('duplique un caisson juste à côté, sans chevauchement', () => {
    const p = emptyProject();
    const a = addItem(p, 'l0', 'metod-bas-60', 2, 2, 'new', { rotation: 90 });
    const b = { ...a, id: uid('i') };
    p.items.push(b);
    duplicateBeside(p, 'after', a, b);
    expect(b.x).toBeCloseTo(2);
    expect(Math.abs(b.y - 2)).toBeCloseTo(0.602);
    expect(checkItemCollision(p, 'l0', 'after', b, [b.id])).toBeFalsy();
  });

  it('regroupe les articles identiques dans le chiffrage', () => {
    const p = emptyProject();
    for (let i = 0; i < 3; i++) addItem(p, 'l0', 'metod-bas-60', i, 0, 'new');
    const lines = computeEstimate(p).lines.filter((l) => l.lot === 'Équipement');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ quantity: 3, total: 285 });
  });
});
