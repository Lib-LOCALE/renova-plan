import { describe, expect, it } from 'vitest';
import { applyCover, faceAt, wallParts } from '../src/lib/model/covers';
import { computeEstimate, roomWallArea, setLinePrice } from '../src/lib/model/estimate';
import { rectPoints } from '../src/lib/model/geometry';
import { parseProject } from '../src/lib/model/migrate';
import { addOpening, addRoom, addWall, splitWall } from '../src/lib/model/ops';
import { emptyProject, type Project } from '../src/lib/model/types';
import { standaloneSvg } from '../src/lib/plan/markup';

/** Deux pièces de 4 × 3 m côte à côte, le long d'un même mur nord de 8 m. */
function flat() {
  const p = emptyProject();
  const north = addWall(p, 'l0', { x: 0, y: 0 }, { x: 8, y: 0 }, 'exterior');
  addWall(p, 'l0', { x: 8, y: 0 }, { x: 8, y: 3 }, 'exterior');
  addWall(p, 'l0', { x: 8, y: 3 }, { x: 0, y: 3 }, 'exterior');
  addWall(p, 'l0', { x: 0, y: 3 }, { x: 0, y: 0 }, 'exterior');
  const middle = addWall(p, 'l0', { x: 4, y: 0 }, { x: 4, y: 3 });
  const a = addRoom(p, 'l0', 'Cuisine', rectPoints(0, 0, 4, 3), 'oak', 'new');
  const b = addRoom(p, 'l0', 'Chambre', rectPoints(4, 0, 4, 3), 'oak', 'new');
  return { p, north, middle, a, b };
}
const cover = (p: Project, x: number, y: number, key: string) => applyCover(p, p.walls, p.rooms, { x, y }, key);
const line = (p: Project, key: string) => computeEstimate(p).lines.find((l) => l.key === key);

describe('revêtements de mur', () => {
  it('découpe une face entre les pièces qui la touchent', () => {
    const { p, north, a, b } = flat();
    expect(wallParts(north, 1, p.rooms).map((x) => [x.from, x.to, x.room?.id])).toEqual([[0, 4, a.id], [4, 8, b.id]]);
    expect(wallParts(north, -1, p.rooms).map((x) => x.room)).toEqual([undefined]);
  });

  it('peint un seul côté du mur visé', () => {
    const { p, north, middle, a, b } = flat();
    expect(faceAt(p.walls, { x: 3.9, y: 1.5 })?.wall.id).toBe(middle.id);
    cover(p, 3.94, 1.5, 'paint:#3d6078');
    expect(a.covers).toEqual({ [middle.id]: { key: 'paint:#3d6078' } });
    expect(b.covers).toBeUndefined();
    cover(p, 2, -0.12, 'brick');
    expect(Object.values(north.covers!).filter(Boolean)).toEqual([{ key: 'brick' }]);
    expect(a.covers![north.id]).toBeUndefined();
  });

  it('un clic dans la pièce couvre tous ses murs, et un mur peut rester blanc', () => {
    const { p, middle, a } = flat();
    expect(cover(p, 2, 1.5, 'paint:#a9b69a')).toEqual({ kind: 'room', id: a.id });
    expect(a.wall).toBe('paint:#a9b69a');
    cover(p, 3.94, 1.5, '');
    expect(a.covers![middle.id].key).toBe('plaster');
    expect(cover(p, 20, 20, 'brick')).toBeNull();
  });

  it('chiffre une crédence sans changer la surface totale des murs', () => {
    const { p, north, a, b } = flat();
    b.redo = { walls: false, floor: false };
    addOpening(p, north, 2, 'window');
    const total = roomWallArea(p, a);
    a.covers = { [north.id]: { key: 'metro', bottom: 0, top: 0.5 } };
    p.budget.waste = 0;
    const o = p.openings[0];
    const hidden = o.width * Math.max(0, 0.5 - o.sill);
    expect(line(p, 'wall:metro')!.quantity).toBeCloseTo(4 * 0.5 - hidden);
    expect(line(p, 'paint')!.quantity + line(p, 'wall:metro')!.quantity).toBeCloseTo(total);
    setLinePrice(p, line(p, 'wall:metro')!, 99);
    expect(p.prices.walls.metro).toBe(99);
  });

  it('chiffre un motif personnel au sol et au mur avec son propre prix', () => {
    const { p, a, b } = flat();
    b.redo = { walls: false, floor: false };
    p.budget.waste = 0;
    p.textures = [{ id: 'x1', name: 'Ciment', src: 'data:image/png;base64,', aspect: 1, width: 0.4, price: 50 }];
    a.floorTexture = 'x1';
    a.wall = 'tex:x1';
    expect(line(p, 'floor:oak')).toBeUndefined();
    expect(line(p, 'tex:x1')!.quantity).toBeCloseTo(12 + roomWallArea(p, a));
    setLinePrice(p, line(p, 'tex:x1')!, 80);
    expect(p.textures[0].price).toBe(80);
    p.textures = [];
    expect(line(p, 'floor:oak')!.quantity).toBeCloseTo(12);
    expect(line(p, 'paint')!.quantity).toBeCloseTo(roomWallArea(p, a));
  });

  it('garde le revêtement quand le mur est coupé, et relit un ancien projet', () => {
    const { p, north, a } = flat();
    a.covers = { [north.id]: { key: 'metro' } };
    const second = splitWall(p, north.id, { x: 2, y: 0 })!;
    expect(a.covers[second.id]).toEqual({ key: 'metro' });
    const old = JSON.parse(JSON.stringify(p));
    delete old.prices.walls;
    expect(parseProject(JSON.stringify(old)).prices.walls.metro).toBe(78);
    expect(standaloneSvg(p, 'l0', 'after')).toContain('class="cv" fill="#eef0ee"');
  });
});
