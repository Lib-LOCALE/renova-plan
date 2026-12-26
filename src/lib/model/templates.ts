import { addBoxedRoom, addItem, addOpening, addWall, addZone, setPlot } from './ops';
import { ANNEX_PRESETS, placeRoom } from './place';
import { rectPoints } from './geometry';
import type { Project, Pt, Wall } from './types';
import { emptyProject, uid } from './types';

function shell(p: Project, level: string, x: number, y: number, w: number, h: number): Wall[] {
  const t = 0.125;
  const [a, b, c, d] = rectPoints(x - t, y - t, w + 2 * t, h + 2 * t);
  return ([[a, b], [b, c], [c, d], [d, a]] as [Pt, Pt][]).map(([m, n]) => addWall(p, level, m, n, 'exterior'));
}

export function sampleFlat(): Project {
  const p = emptyProject('Appartement T2');
  const [n, , s] = shell(p, 'l0', 0, 0, 8, 6);
  const sejour = addBoxedRoom(p, 'l0', 'Pièce de vie', 0, 0, 5, 6, 'oak');
  sejour.color = '#f3c969';
  const ch = addBoxedRoom(p, 'l0', 'Chambre', 5.1, 0, 2.9, 3.4, 'oak');
  ch.color = '#a98ccf';
  const sdb = addBoxedRoom(p, 'l0', "Salle d'eau", 5.1, 3.5, 2.9, 2.5, 'tile');
  sdb.color = '#62b7d3';
  addOpening(p, n, 2.5, 'bay-window', 'existing', { tag: '1' });
  addOpening(p, n, 6.6, 'window', 'existing', { tag: '2' });
  addOpening(p, s, 1.2, 'entry-door');
  addItem(p, 'l0', 'sofa', 2.4, 2.6);
  addItem(p, 'l0', 'counter', 2.8, 5.65);
  addItem(p, 'l0', 'bed-double', 6.6, 1.15);
  addItem(p, 'l0', 'shower', 7.3, 5.4);
  return p;
}

export function sampleHouseWithGarden(): Project {
  const p = emptyProject('Maison avec jardin');
  // Parcelle 20 × 25 m (nord = rue, sud = jardin/piscine)
  setPlot(p, rectPoints(-5, -8, 20, 25), 'grass');

  // Enveloppe maison 10 × 8 m
  const [n, , s, w] = shell(p, 'l0', 0, 0, 10, 8);
  const sejour = addBoxedRoom(p, 'l0', 'Séjour', 0, 3.5, 5.8, 4.5, 'oak');
  sejour.color = '#f3c969';
  const cuisine = addBoxedRoom(p, 'l0', 'Cuisine', 0, 0, 5.8, 3.4, 'tile');
  cuisine.color = '#5fbfa8';
  const ch1 = addBoxedRoom(p, 'l0', 'Chambre parentale', 5.9, 0, 4.1, 3.8, 'oak');
  ch1.color = '#a98ccf';
  const ch2 = addBoxedRoom(p, 'l0', 'Chambre 2', 5.9, 5.5, 4.1, 2.5, 'oak');
  ch2.color = '#f2a65a';
  const sdb = addBoxedRoom(p, 'l0', 'Salle de bain', 5.9, 3.9, 4.1, 1.5, 'tile');
  sdb.color = '#62b7d3';

  addOpening(p, n, 2.9, 'entry-door', 'existing');
  addOpening(p, n, 8.0, 'window', 'existing');
  addOpening(p, s, 7.1, 'bay-window', 'existing', { width: 2.6 });
  addOpening(p, s, 2.2, 'window', 'existing');
  addOpening(p, w, 1.7, 'window', 'existing');
  addItem(p, 'l0', 'sofa', 2.8, 5.5);
  addItem(p, 'l0', 'counter', 0.4, 1.7, 'existing', { rotation: 270 });
  addItem(p, 'l0', 'bed-double', 8.0, 1.2);

  // Toiture principale 2 pans
  p.roofs.push({
    id: uid('t'),
    level: 'l0',
    x: 0,
    y: 0,
    w: 10,
    d: 8,
    kind: 'gable',
    ridge: 'x',
    rise: 2.0,
    overhang: 0.35,
    color: '#a8583c',
  });

  // Garage simple accolé à l'est (3 × 6 m)
  const garagePreset = ANNEX_PRESETS.find((x) => x.id === 'garage-1')!;
  placeRoom(p, 'l0', 'after', garagePreset, { x: 11.75, y: 3.0 }, 'existing', 'exterior', 180);

  // Allée voiture enrobé reliant la rue au garage
  addZone(p, 'Allée voiture', rectPoints(10.0, -8, 3.6, 8), 'asphalt', 'new', { elevation: 0.015 });
  // Chemin pavé vers l'entrée
  addZone(p, 'Allée pavée', rectPoints(2.0, -8, 1.8, 8), 'paving', 'new', { elevation: 0.015 });
  // Terrasse bois plein sud
  addZone(p, 'Terrasse bois', rectPoints(0, 8.15, 7, 3.5), 'wood-deck', 'new', { elevation: 0.04 });
  // Piscine 8 × 4 au sud
  addZone(p, 'Piscine 8×4', rectPoints(5.8, 12.3, 8, 4), 'water', 'new', { depth: 1.5 });
  // Potager à l'ouest
  addZone(p, 'Potager / Massif', rectPoints(-4.2, 10.2, 3.6, 2.2), 'soil', 'new', { elevation: 0.02 });

  // Murette nord avec portail coulissant + portillon
  const frontWall = addWall(p, 'l0', { x: -5, y: -8 }, { x: 15, y: -8 }, 'low-wall', 'new');
  addOpening(p, frontWall, 16.8, 'sliding-gate', 'new');
  addOpening(p, frontWall, 7.9, 'wicket', 'new');

  // Clôtures & haies sur les côtés et le fond
  addWall(p, 'l0', { x: -5, y: -8 }, { x: -5, y: 17 }, 'fence', 'new');
  addWall(p, 'l0', { x: 15, y: -8 }, { x: 15, y: 17 }, 'fence', 'new');
  addWall(p, 'l0', { x: -5, y: 17 }, { x: 15, y: 17 }, 'hedge', 'new');

  // Aménagements jardin
  addItem(p, 'l0', 'ext-voiture', 11.8, -4.0, 'existing', { rotation: 90 });
  addItem(p, 'l0', 'ext-pergola', 3.0, 9.9, 'new');
  addItem(p, 'l0', 'ext-salon-jardin', 3.0, 9.9, 'new');
  addItem(p, 'l0', 'ext-transat', 8.0, 11.1, 'new');
  addItem(p, 'l0', 'ext-transat', 9.2, 11.1, 'new');
  addItem(p, 'l0', 'ext-abri-bois', -3.0, 15.0, 'new');
  addItem(p, 'l0', 'ext-potager', -2.4, 11.3, 'new');
  addItem(p, 'l0', 'ext-arbre', -2.5, -4.2, 'existing');
  addItem(p, 'l0', 'ext-arbre', 2.4, 14.4, 'existing');
  addItem(p, 'l0', 'ext-olivier', 6.5, -3.5, 'new');
  addItem(p, 'l0', 'ext-buisson', -3.5, 4.5, 'new');

  return p;
}

export const blankProject = () => emptyProject('Nouveau projet');
