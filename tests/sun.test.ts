import { describe, expect, it } from 'vitest';
import { addWall, setPlot } from '../src/lib/model/ops';
import { clampHour, compass, daylight, fmtHour, hedgeFacts, lighting, moments, shadows, sunAt, treeFacts, treeShadow } from '../src/lib/model/sun';
import { sampleHouseWithGarden } from '../src/lib/model/templates';
import { addItem } from '../src/lib/model/ops';
import { polygonArea, rectPoints } from '../src/lib/model/geometry';
import { emptyProject } from '../src/lib/model/types';
import { applyParcel, ringToMeters } from '../src/lib/state/ign';

const garden = () => {
  const p = emptyProject('Essai');
  setPlot(p, rectPoints(0, 0, 20, 20));
  return p;
};
const plant = (p: ReturnType<typeof garden>, kind: string, x: number, y: number, h: number) => {
  const i = addItem(p, 'l0', kind, x, y);
  i.h = h;
  return i;
};

describe('soleil', () => {
  it('se lève à l’est, passe au sud et se couche à l’ouest', () => {
    const p = emptyProject('Essai');
    for (const season of ['summer', 'mid', 'winter'] as const) {
      const { rise, set } = daylight(p, season);
      const noon = sunAt(p, season, moments(p, season).noon);
      expect(sunAt(p, season, rise + 0.2).dir.x).toBeGreaterThan(0.5);
      expect(sunAt(p, season, set - 0.2).dir.x).toBeLessThan(-0.5);
      expect(compass(noon.azimuth)).toBe('S');
      expect(noon.dir.y).toBeCloseTo(1, 3);
    }
    expect(sunAt(p, 'summer', 13.85).altitude).toBeCloseTo(66.84, 1);
    expect(sunAt(p, 'winter', 12.8).altitude).toBeCloseTo(19.96, 1);
  });
  it('tourne avec le nord du projet et la journée suit la saison', () => {
    const p = emptyProject('Essai');
    p.north = 90;
    expect(sunAt(p, 'mid', moments(p, 'mid').noon).dir.x).toBeCloseTo(-1, 3);
    const long = (s: 'summer' | 'winter') => daylight(p, s).set - daylight(p, s).rise;
    expect(long('summer')).toBeGreaterThan(15);
    expect(long('winter')).toBeLessThan(9);
    expect(clampHour(p, 'winter', 22)).toBeCloseTo(daylight(p, 'winter').set);
    expect(fmtHour(13.999)).toBe('14h00');
  });
});

describe('ombres et végétaux', () => {
  it('l’ombre d’un arbre part à l’opposé du soleil et s’allonge en hiver', () => {
    const p = garden();
    const tree = plant(p, 'ext-arbre', 10, 10, 5);
    const reach = (s: 'summer' | 'winter') => 10 - Math.min(...treeShadow(tree, sunAt(p, s, moments(p, s).noon)).map((q) => q.y));
    expect(reach('winter')).toBeGreaterThan(reach('summer') * 2);
    expect(shadows(p, 'after', sunAt(p, 'winter', 12.8), 'winter')).toMatchObject({ dense: [], light: [expect.any(Array)] });
    expect(shadows(p, 'after', sunAt(p, 'summer', 13), 'summer').light).toHaveLength(0);
    expect(shadows(p, 'after', sunAt(p, 'winter', 23), 'winter').light).toHaveLength(0);
  });
  it('contrôle la distance aux voisins selon la hauteur', () => {
    const p = garden();
    expect(treeFacts(p, 'after', plant(p, 'ext-arbre', 18.5, 10, 5))).toMatchObject({ required: 2, ok: false, limit: { side: 'E' } });
    expect(treeFacts(p, 'after', plant(p, 'ext-arbre', 18.5, 10, 1.8))).toMatchObject({ required: 0.5, ok: true });
    expect(treeFacts(p, 'after', plant(p, 'ext-arbre', 24, 10, 5))).toMatchObject({ outside: true, limit: null, ok: false });
    const hedge = addWall(p, 'l0', { x: 4, y: 0 }, { x: 14, y: 0 }, 'hedge')!;
    const facts = hedgeFacts(p, 'after', hedge);
    expect(facts.limit).toMatchObject({ distance: 0, side: 'N' });
  });
  it('donne un éclairage et des ombres sur la maison avec jardin', () => {
    const p = sampleHouseWithGarden();
    expect(shadows(p, 'after', sunAt(p, 'summer', 17), 'summer').dense.length).toBeGreaterThan(20);
    for (const h of Object.values(moments(p, 'winter'))) expect(lighting(p, 'after', 'winter', h)).toBeTruthy();
  });
});

describe('parcelle de l’IGN', () => {
  // Carré inventé d'environ 30 m de côté, avec un point inutile au milieu d'un bord.
  const [dx, dy] = [30 / (111320 * Math.cos((46.6 * Math.PI) / 180)), 30 / 111132];
  const ring: [number, number][] = [[2, 46.6], [2 + dx / 2, 46.6], [2 + dx, 46.6], [2 + dx, 46.6 + dy], [2, 46.6 + dy], [2, 46.6]];
  it('devient un contour en mètres, sans point superflu', () => {
    const { points, latitude } = ringToMeters(ring);
    expect(points).toHaveLength(4);
    expect(polygonArea(points)).toBeGreaterThan(895);
    expect(polygonArea(points)).toBeLessThan(905);
    expect(latitude).toBeCloseTo(46.6, 2);
  });
  it('se pose autour de la maison et règle la latitude', () => {
    const p = sampleHouseWithGarden();
    applyParcel(p, { ...ringToMeters(ring), name: 'AB 12', city: 'Exempleville' });
    expect(p.plot?.name).toBe('AB 12');
    expect(p.latitude).toBe(46.6);
  });
});
