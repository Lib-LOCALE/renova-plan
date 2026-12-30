import { describe, expect, it } from 'vitest';
import { CATALOG } from '../src/lib/model/catalog';
import { bathVolume, board, boardCsv, circuits, electricReport, isMet, loadsOf, roomUse, switchLinks, toggleControl } from '../src/lib/model/electric';
import { addItem, addOpening, addRoom, addWall } from '../src/lib/model/ops';
import { emptyProject, type Project } from '../src/lib/model/types';
import { fixtureOf, waterNet, waterReport } from '../src/lib/model/water';

const rect = (x: number, y: number, w: number, h: number) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
/** Séjour de 6 × 5 m à gauche, salle de bain de 3 × 2,5 m à droite. */
function flat() {
  const p = emptyProject();
  addRoom(p, 'l0', 'Séjour', rect(0, 0, 6, 5));
  addRoom(p, 'l0', 'Salle de bain', rect(6.1, 0, 3, 2.5));
  return p;
}
const put = (p: Project, kind: string, x: number, y: number, extra = {}) => {
  const it = addItem(p, 'l0', kind, x, y);
  // Pose exacte : l'essai porte sur le calcul, pas sur l'accrochage.
  return Object.assign(it, { x, y, rotation: 0 }, extra);
};
const check = (p: Project, room: string, kind: string) => electricReport(p, 'after').rooms.find((r) => r.room.name === room)?.checks.find((c) => c.kind === kind);

describe('électricité', () => {
  it('reconnaît l’usage des pièces', () => {
    const names = ['Séjour', 'Cuisine ouverte', 'Séjour / cuisine', 'Cuisine', 'Chambre 2', 'Salle d’eau', 'SdB', 'WC', 'Entrée', 'Bureau', 'Garage simple', 'Master bedroom', 'Salle à manger'];
    expect(names.map(roomUse)).toEqual(['living', 'open', 'open', 'kitchen', 'bedroom', 'bath', 'bath', 'wc', 'hall', 'other', 'annex', 'bedroom', 'living']);
  });

  it('relie un interrupteur aux lampes de sa pièce, puis à celles qu’on choisit', () => {
    const p = flat();
    const s = put(p, 'elec-inter', 1, 0.02);
    const a = put(p, 'elec-plafonnier', 3, 2);
    const b = put(p, 'elec-plafonnier', 7, 1);
    expect(switchLinks(p, 'after').map((l) => l.to.id)).toEqual([a.id]);
    toggleControl(p, s.id, b.id, 'after');
    expect(switchLinks(p, 'after').map((l) => l.to.id)).toEqual([a.id, b.id]);
    toggleControl(p, s.id, a.id, 'after');
    expect(switchLinks(p, 'after')).toMatchObject([{ to: { id: b.id }, chosen: true }]);
    // Une lampe choisie ailleurs quitte l'interrupteur de sa pièce.
    put(p, 'elec-inter', 7, 0.02);
    expect(switchLinks(p, 'after')).toHaveLength(1);
  });

  it('compte les prises une à une, selon la surface', () => {
    const p = flat();
    expect(check(p, 'Séjour', 'sockets')).toMatchObject({ have: 0, need: 7 });
    put(p, 'elec-prise-quadruple', 1, 0.02);
    put(p, 'elec-prise-triple', 3, 0.02);
    expect(isMet(check(p, 'Séjour', 'sockets')!)).toBe(true);
    p.rooms[0].points = rect(0, 0, 4, 5);
    expect(check(p, 'Séjour', 'sockets')!.need).toBe(5);
    expect(check(p, 'Séjour', 'vent')).toBeUndefined();
    expect(check(p, 'Salle de bain', 'vent')).toMatchObject({ need: 1, flow: 15 });
  });

  it('demande quatre prises au-dessus du plan de cuisine et une sortie pour la plaque', () => {
    const p = emptyProject();
    addRoom(p, 'l0', 'Cuisine', rect(0, 0, 4, 3));
    put(p, 'elec-prise-double', 1, 0.02);
    put(p, 'elec-prise-plan', 2, 0.02);
    put(p, 'cui-plaque-ind-4f-60', 3, 0.35);
    expect(check(p, 'Cuisine', 'sockets')).toMatchObject({ have: 4, need: 6 });
    expect(check(p, 'Cuisine', 'counter')).toMatchObject({ have: 2, need: 4 });
    expect(check(p, 'Cuisine', 'cook')).toMatchObject({ have: 0, need: 1 });
    put(p, 'elec-prise-plan', 3, 0.02);
    expect(electricReport(p, 'after').alerts).toMatchObject([{ kind: 'over-hob' }]);
  });

  it('allume un couloir des deux côtés', () => {
    const p = emptyProject();
    addRoom(p, 'l0', 'Couloir', rect(0, 0, 5, 1.2));
    for (const [x1, x2] of [[0, 0], [5, 5]]) addOpening(p, addWall(p, 'l0', { x: x1, y: -0.5 }, { x: x2, y: 1.7 }, 'partition'), 1.1, 'door');
    put(p, 'elec-plafonnier', 2.5, 0.6);
    put(p, 'elec-va-et-vient', 1, 0.02);
    expect(check(p, 'Couloir', 'switch')).toMatchObject({ have: 1, need: 2 });
  });

  it('refuse prise et lave-linge près de la baignoire', () => {
    const p = flat();
    const tub = put(p, 'bathtub', 7, 0.4, { w: 1.7, d: 0.75 });
    const near = put(p, 'elec-prise-ip44', 8.2, 0.02);
    const over = put(p, 'elec-applique', 7, 0.06);
    const far = put(p, 'elec-prise-ip44', 8.9, 0.02);
    put(p, 'elec-spot', 7, 0.4);
    expect([near, over, far].map((i) => bathVolume([tub], i))).toEqual([2, 1, null]);
    expect(electricReport(p, 'after').alerts.map((a) => [a.item.id, a.volume])).toEqual([[near.id, 2], [over.id, 1]]);
  });

  it('signale une hauteur hors limites', () => {
    const p = flat();
    put(p, 'elec-inter', 1, 0.02, { elevation: 1.45 });
    put(p, 'elec-prise', 2, 0.02, { elevation: 0.02 });
    put(p, 'elec-prise', 3, 0.02, { elevation: 1.8 });
    expect(electricReport(p, 'after').alerts.map((a) => a.kind)).toEqual(['high', 'low']);
  });

  it('sépare les circuits et garde plaque et lave-linge sous un différentiel de type A', () => {
    const p = flat();
    for (let i = 0; i < 9; i++) put(p, 'elec-plafonnier', 0.5 + i * 0.6, 2);
    for (let i = 0; i < 7; i++) put(p, 'elec-prise-double', 0.5 + i * 0.6, 0.02);
    for (const [k, x] of [['cui-plaque-ind-4f-60', 1], ['washer', 7], ['seche-linge-60', 8], ['ballon-200', 8.5], ['radiateur-elec-2000', 4], ['radiateur-elec-2000', 5], ['radiateur-elec-1500', 8]] as const) put(p, k, x, 1);
    const all = circuits(p, 'after');
    const of = (k: string) => all.filter((c) => c.kind === k);
    expect(of('light').map((c) => c.points)).toEqual([5, 4]);
    expect(of('socket').map((c) => c.points)).toEqual([12, 2]);
    expect(of('heating')).toHaveLength(2);
    expect(of('dryer')).toHaveLength(1);
    const b = board(p, 'after');
    expect(b.groups.every((g) => g.circuits.length <= 8)).toBe(true);
    expect(b.groups.find((g) => g.type === 'A')!.circuits.map((c) => c.kind)).toEqual(expect.arrayContaining(['cook', 'washer']));
    expect(b.groups.filter((g) => g.circuits.some((c) => c.kind === 'light'))).toHaveLength(2);
    expect(b.groups.flatMap((g) => g.circuits)).toHaveLength(all.length);
    expect(board(emptyProject(), 'after').rows).toBe(0);
  });

  it('exporte le tableau électrique en CSV lisible', () => {
    const p = flat();
    put(p, 'elec-plafonnier', 2, 2);
    put(p, 'elec-prise-double', 1, 0.02);
    put(p, 'cui-plaque-ind-4f-60', 3, 0.35);
    const csv = boardCsv(p, 'after');
    expect(csv.startsWith('\ufeff"Rangée";"Différentiel";"Circuit"')).toBe(true);
    expect(csv).toContain('"Plaque";"32";"6"');
    expect(csv).toContain('"Prises";"20";"2,5"');
    expect(csv).toContain('"Lumière";"16";"1,5"');
  });

  it('ne laisse aucun appareil du catalogue sans réponse', () => {
    const load = (re: RegExp) => CATALOG.filter((c) => re.test(c.label)).map((c) => [c.kind, loadsOf(c.kind)[0]]);
    expect(load(/^Lave-linge/).every(([, l]) => l === 'washer')).toBe(true);
    expect(load(/^Lave-vaiss/).every(([, l]) => l === 'dishwasher')).toBe(true);
    expect(load(/^(Ballon|Thermodynamique|Velis)/).every(([, l]) => l === 'tank')).toBe(true);
    expect(load(/four( |$)/i).filter(([, l]) => l !== 'oven' && l !== 'cook')).toEqual([]);
  });
});

describe('eau', () => {
  const bath = () => {
    const p = flat();
    addWall(p, 'l0', { x: 6.05, y: 0 }, { x: 6.05, y: 5 }, 'partition');
    put(p, 'bathtub', 7, 0.4);
    put(p, 'toilet', 8.6, 0.4);
    return p;
  };

  it('dit ce qui manque avant de tracer', () => {
    const p = bath();
    expect(waterReport(p, 'after').missing).toEqual(['inlet', 'heater', 'stack']);
    expect(waterNet(p, 'l0', 'after').runs).toEqual([]);
    expect(waterReport(emptyProject(), 'after').missing).toEqual([]);
  });

  it('amène l’eau et évacue chaque appareil, le WC en 100', () => {
    const p = bath();
    put(p, 'eau-arrivee', 0.2, 0.2);
    put(p, 'eau-chute', 8.9, 2.3);
    put(p, 'ballon-200', 0.6, 0.3);
    const net = waterNet(p, 'l0', 'after');
    const tub = net.branches.find((b) => b.item.kind === 'bathtub')!;
    const wc = net.branches.find((b) => b.item.kind === 'toilet')!;
    expect(tub.cold).toBeGreaterThan(5);
    expect(tub.hot).toBeGreaterThan(5);
    expect(wc.hot).toBeUndefined();
    expect(wc.size).toBe(100);
    // L'eau froide se partage : le réseau est plus court que la somme des trajets.
    expect(net.length.cold).toBeLessThan(net.branches.reduce((s, b) => s + (b.cold ?? 0), 0));
    expect(Object.keys(net.length.waste)).toEqual(['40', '100']);
    for (const r of net.runs) for (let i = 1; i < r.points.length; i++) expect(Math.min(Math.abs(r.points[i].x - r.points[i - 1].x), Math.abs(r.points[i].y - r.points[i - 1].y))).toBeLessThan(1e-6);
  });

  it('reprend la colonne de l’étage du dessous et ignore un sèche-linge', () => {
    const p = bath();
    p.levels.push({ ...p.levels[0], id: 'l1', name: 'Étage', elevation: 2.7 });
    put(p, 'eau-chute', 1, 1, { level: 'l1' });
    expect(waterNet(p, 'l0', 'after').branches.length).toBeGreaterThan(0);
    expect(fixtureOf(put(p, 'seche-linge-60', 1, 1))).toBeNull();
  });

  it('reste rapide sur une grande maison', () => {
    const p = emptyProject();
    addRoom(p, 'l0', 'Séjour', rect(0, 0, 20, 14));
    put(p, 'eau-arrivee', 0.2, 0.2);
    put(p, 'eau-chute', 19.5, 13.5);
    put(p, 'ballon-200', 1, 0.4);
    for (let i = 0; i < 14; i++) put(p, 'basin', 1 + i * 1.3, i % 2 ? 13.6 : 0.4);
    const t = performance.now();
    waterNet(p, 'l0', 'after');
    const ms = performance.now() - t;
    console.log(`réseau : ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(3000);
  });
});
