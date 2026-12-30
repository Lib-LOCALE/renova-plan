import { describe, expect, it } from 'vitest';
import { facades, facing, roomElevations, roomSides, section } from '../src/lib/model/elevation';
import { addBoxedRoom, addItem, addOpening } from '../src/lib/model/ops';
import { coverWithRoof } from '../src/lib/model/roof';
import { blankProject } from '../src/lib/model/templates';
import { buildSheets, drawArea, type SheetOptions } from '../src/lib/plan/sheet';

/** Cuisine de 4 × 3 m : fenêtre au nord, meuble bas contre le même mur. */
function kitchen() {
  const p = blankProject();
  const l = p.levels[0];
  const room = addBoxedRoom(p, l.id, 'Cuisine', 0, 0, 4, 3, 'tile', 'existing', 'exterior');
  const north = p.walls.find((w) => w.a.y < 0 && w.b.y < 0)!;
  addOpening(p, north, 2.2, 'window', 'existing', { width: 1.2, height: 1, sill: 1.1 });
  addItem(p, l.id, 'counter', 1, 0.32, 'new', { w: 1.8, d: 0.6, h: 0.9 });
  return { p, l, room };
}
const options = (o: Partial<SheetOptions> = {}): SheetOptions => ({
  paper: 'a3', scale: 'auto', draw: 'color', plans: ['after'], rooms: [], roomsPhase: 'after', facades: false, sections: false, tr: (s) => s, date: '30/12/2026', shot: () => 'data:,', ...o,
});

describe('élévations', () => {
  it('donne une vue par mur, à la bonne largeur', () => {
    const { p, room } = kitchen();
    expect(roomSides(room)).toHaveLength(4);
    const views = roomElevations(p, room, 'after');
    expect(views.map((v) => v.width).sort()).toEqual([3, 3, 4, 4]);
    expect(views.map((v) => v.mark)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('ne garde sur un mur que les meubles qui le touchent, et cote la fenêtre', () => {
    const { p, room } = kitchen();
    const north = roomElevations(p, room, 'after').find((v) => v.look.y < -0.9)!;
    expect(north.project.items).toHaveLength(1);
    expect(north.heights.flat()).toEqual(expect.arrayContaining([0.9, 1.1, 2.1]));
    for (const chain of north.below) {
      expect(chain[0]).toBe(0);
      expect(chain[chain.length - 1]).toBe(4);
      expect([...chain].sort((a, b) => a - b)).toEqual(chain);
    }
    const south = roomElevations(p, room, 'after').find((v) => v.look.y > 0.9)!;
    expect(south.project.items).toHaveLength(0);
    // Avant travaux, le meuble neuf n'est pas dessiné.
    expect(roomElevations(p, room, 'before').every((v) => !v.project.items.length)).toBe(true);
  });

  it('réunit les morceaux alignés d’un même mur', () => {
    const points = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }];
    expect(roomSides({ points })).toHaveLength(4);
  });
});

describe('façades et coupes', () => {
  it('nomme les façades selon le nord du projet', () => {
    const { p } = kitchen();
    p.north = 0;
    expect(facing(p, { x: 0, y: 1 })).toBe('nord');
    expect(facing(p, { x: -1, y: 0 })).toBe('est');
    expect(new Set(facades(p, 'after').map((v) => v.title)).size).toBe(4);
  });

  it('monte jusqu’au faîtage et évide la fenêtre coupée', () => {
    const { p, l } = kitchen();
    const roof = coverWithRoof(p, l.id, 'gable')!;
    const cut = section(p, 'y', 0.5, 'after')!;
    expect(cut.y1).toBeCloseTo(l.height + roof.rise, 3);
    // Le trait passe dans la fenêtre : l'allège et le linteau sont deux morceaux.
    const spans = cut.cut.map((c) => [Math.min(...c.map((q) => q.y)), Math.max(...c.map((q) => q.y))]);
    expect(spans.some(([a, b]) => Math.abs(a + l.slab) < 1e-6 && Math.abs(b - 1.1) < 1e-6)).toBe(true);
    expect(spans.some(([a]) => Math.abs(a - 2.1) < 1e-6)).toBe(true);
  });

  it('ne dessine rien sans maison', () => {
    expect(facades(blankProject(), 'after')).toEqual([]);
    expect(section(blankProject(), 'x', null, 'after')).toBeNull();
  });
});

describe('planches', () => {
  it('garde l’échelle demandée, ou passe à la suivante qui tient', () => {
    const { p } = kitchen();
    expect(buildSheets(p, options({ scale: 50 }))[0]).toMatchObject({ scale: 50, reduced: false });
    const [big] = buildSheets(p, options({ scale: 20, paper: 'a4' }));
    expect(big.reduced).toBe(true);
    expect(big.scale).toBeGreaterThan(20);
  });

  it('numérote les feuilles et reste dans le cadre', () => {
    const { p, room } = kitchen();
    const sheets = buildSheets(p, options({ rooms: [room.id], facades: true, sections: true }));
    expect(sheets.map((s) => s.title)).toEqual(['Plan', 'Élévations · Cuisine', 'Façades', 'Coupes']);
    for (const s of sheets) expect(s.svg).toContain(`1:${s.scale}`);
    const area = drawArea('a4');
    expect(area.x + area.w).toBeLessThanOrEqual(297);
  });
});
