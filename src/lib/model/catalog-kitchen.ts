import type { CatalogEntry } from './catalog';

/** Meubles de cuisine aux dimensions réelles Leroy Merlin Delinia iD, Castorama/Brico Dépôt GoodHome & IKEA. */
export const CATALOG_KITCHEN: CatalogEntry[] = [
  // Meubles bas (P 60 cm, H 90 cm plan inclus)
  { kind: 'cui-bas-15', label: 'Bas range-bouteilles', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.15, d: 0.60, h: 0.90, note: '15×60', cost: 115, color: '#eceae4' },
  { kind: 'cui-bas-30', label: 'Meuble bas 1 porte', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.30, d: 0.60, h: 0.90, note: '30×60', cost: 95, color: '#eceae4' },
  { kind: 'cui-bas-40', label: 'Meuble bas 1 porte', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.40, d: 0.60, h: 0.90, note: '40×60', cost: 110, color: '#eceae4' },
  { kind: 'cui-bas-45', label: 'Meuble bas 1 porte', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.45, d: 0.60, h: 0.90, note: '45×60', cost: 120, color: '#eceae4' },
  { kind: 'cui-bas-60', label: 'Meuble bas 1 porte', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 0.90, note: '60×60', cost: 135, color: '#eceae4' },
  { kind: 'cui-bas-80', label: 'Meuble bas 2 portes', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.60, h: 0.90, note: '80×60', cost: 165, color: '#eceae4' },
  { kind: 'cui-bas-tiroirs-40', label: 'Casserolier 3 tiroirs', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.40, d: 0.60, h: 0.90, note: '40×60', cost: 195, color: '#eceae4' },
  { kind: 'cui-bas-tiroirs-60', label: 'Casserolier 3 tiroirs', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 0.90, note: '60×60', cost: 245, color: '#eceae4' },
  { kind: 'cui-bas-tiroirs-80', label: 'Casserolier 3 tiroirs', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.60, h: 0.90, note: '80×60', cost: 295, color: '#eceae4' },
  { kind: 'cui-bas-tiroirs-90', label: 'Casserolier 3 tiroirs', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.90, d: 0.60, h: 0.90, note: '90×60', cost: 330, color: '#eceae4' },
  { kind: 'cui-bas-four-60', label: 'Meuble bas four', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 0.90, note: '60×60', cost: 125, color: '#eceae4' },
  { kind: 'cui-bas-evier-60', label: 'Sous-évier 1 cuve', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 0.90, note: '60×60', cost: 155, color: '#eceae4' },
  { kind: 'cui-bas-evier-80', label: 'Sous-évier 2 portes', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.60, h: 0.90, note: '80×60', cost: 190, color: '#eceae4' },
  { kind: 'cui-bas-evier-120', label: 'Sous-évier 2 cuves', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 1.20, d: 0.60, h: 0.90, note: '120×60', cost: 260, color: '#eceae4' },
  { kind: 'cui-bas-poubelle-60', label: 'Meuble tri sélectif', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 0.90, note: '60×60', cost: 210, color: '#eceae4' },

  // Angles
  { kind: 'cui-angle-90', label: 'Angle bas L 93×93', group: 'Cuisine', sub: 'Angles', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.93, d: 0.93, h: 0.90, note: '93×93', cost: 340, color: '#eceae4' },
  { kind: 'cui-angle-106', label: 'Angle bas Delinia', group: 'Cuisine', sub: 'Angles', brand: 'Leroy Merlin Delinia iD', palette: 'kitchen-facade', w: 1.06, d: 0.60, h: 0.90, note: '106×60', cost: 290, color: '#eceae4' },
  { kind: 'cui-angle-120', label: 'Angle bas GoodHome', group: 'Cuisine', sub: 'Angles', brand: 'Brico Dépôt / Castorama GoodHome', palette: 'kitchen-facade', w: 1.20, d: 0.60, h: 0.90, note: '120×60', cost: 380, color: '#eceae4' },
  { kind: 'cui-haut-angle', label: 'Angle haut L 67×67', group: 'Cuisine', sub: 'Angles', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.67, d: 0.67, h: 0.77, elevation: 1.45, mount: 'wall', note: '67×67', cost: 210, color: '#f1efe9' },

  // Meubles hauts (muraux, P 35 cm)
  { kind: 'cui-haut-30', label: 'Meuble haut 1 porte', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.30, d: 0.35, h: 0.77, elevation: 1.45, mount: 'wall', note: '30×35', cost: 75, color: '#f1efe9' },
  { kind: 'cui-haut-40', label: 'Meuble haut 1 porte', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.40, d: 0.35, h: 0.77, elevation: 1.45, mount: 'wall', note: '40×35', cost: 85, color: '#f1efe9' },
  { kind: 'cui-haut-60', label: 'Meuble haut 1 porte', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.35, h: 0.77, elevation: 1.45, mount: 'wall', note: '60×35', cost: 105, color: '#f1efe9' },
  { kind: 'cui-haut-80', label: 'Meuble haut 2 portes', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.35, h: 0.77, elevation: 1.45, mount: 'wall', note: '80×35', cost: 135, color: '#f1efe9' },
  { kind: 'cui-haut-relevable-60', label: 'Haut relevable', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.35, h: 0.39, elevation: 1.83, mount: 'wall', note: '60×35', cost: 125, color: '#f1efe9' },
  { kind: 'cui-haut-relevable-80', label: 'Haut relevable', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.35, h: 0.39, elevation: 1.83, mount: 'wall', note: '80×35', cost: 155, color: '#f1efe9' },
  { kind: 'cui-haut-hotte-60', label: 'Haut dessus hotte', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.35, h: 0.58, elevation: 1.64, mount: 'wall', note: '60×35', cost: 95, color: '#f1efe9' },
  { kind: 'cui-haut-vitre-80', label: 'Haut vitré 2 portes', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.35, h: 0.77, elevation: 1.45, mount: 'wall', note: '80×35', cost: 195, color: '#f1efe9' },
  { kind: 'cui-etagere-120', label: 'Étagère murale bois', group: 'Cuisine', sub: 'Hauts', brand: 'Leroy Merlin / IKEA', palette: 'ikea-oak-dark', w: 1.20, d: 0.25, h: 0.04, elevation: 1.55, mount: 'wall', note: '120×25', cost: 45, color: '#c49a6c' },

  // Colonnes
  { kind: 'cui-col-garde-40', label: 'Colonne rangement', group: 'Cuisine', sub: 'Colonnes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.40, d: 0.60, h: 2.24, note: '40×60', cost: 310, color: '#eceae4' },
  { kind: 'cui-col-garde-60', label: 'Colonne garde-manger', group: 'Cuisine', sub: 'Colonnes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 2.24, note: '60×60', cost: 360, color: '#eceae4' },
  { kind: 'cui-col-four-60', label: 'Colonne four & M-O', group: 'Cuisine', sub: 'Colonnes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 2.24, note: '60×60', cost: 390, color: '#eceae4' },
  { kind: 'cui-col-frigo-60', label: 'Colonne frigo encastr.', group: 'Cuisine', sub: 'Colonnes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 2.24, note: '60×60', cost: 340, color: '#eceae4' },
  { kind: 'cui-demi-col-60', label: 'Demi-colonne four', group: 'Cuisine', sub: 'Colonnes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 1.48, note: '60×60', cost: 280, color: '#eceae4' },

  // Plaques de cuisson posables sur meuble bas ou îlot (H 90 cm)
  { kind: 'cui-plaque-domino-30', label: 'Plaque domino 30', group: 'Cuisine', sub: 'Plaques', brand: 'Leroy Merlin / Castorama', palette: 'hob-glass', w: 0.30, d: 0.52, h: 0.05, elevation: 0.90, free: true, note: '30×52', cost: 179, color: '#1b1e22' },
  { kind: 'cui-plaque-ind-3f-60', label: 'Induction 3 foyers 60', group: 'Cuisine', sub: 'Plaques', brand: 'IKEA / Castorama / LM', palette: 'hob-glass', w: 0.59, d: 0.52, h: 0.05, elevation: 0.90, free: true, note: '59×52', cost: 299, color: '#1b1e22' },
  { kind: 'cui-plaque-ind-4f-60', label: 'Induction 4 foyers 60', group: 'Cuisine', sub: 'Plaques', brand: 'IKEA / Leroy Merlin / BD', palette: 'hob-glass', w: 0.59, d: 0.52, h: 0.05, elevation: 0.90, free: true, note: '59×52', cost: 369, color: '#1b1e22' },
  { kind: 'cui-plaque-ind-flex-80', label: 'Induction flex 80', group: 'Cuisine', sub: 'Plaques', brand: 'IKEA / Leroy Merlin', palette: 'hob-glass', w: 0.78, d: 0.52, h: 0.05, elevation: 0.90, free: true, note: '78×52', cost: 599, color: '#1b1e22' },
  { kind: 'cui-plaque-aspirante-80', label: 'Induction aspirante 80', group: 'Cuisine', sub: 'Plaques', brand: 'IKEA FÖRDELAKTIG / LM', palette: 'hob-glass', w: 0.83, d: 0.52, h: 0.06, elevation: 0.90, free: true, note: '83×52', cost: 1299, color: '#1b1e22' },
  { kind: 'cui-plaque-vitro-60', label: 'Vitrocéramique 60', group: 'Cuisine', sub: 'Plaques', brand: 'Brico Dépôt / Castorama', palette: 'hob-glass', w: 0.59, d: 0.52, h: 0.05, elevation: 0.90, free: true, note: '59×52', cost: 199, color: '#1b1e22' },
  { kind: 'cui-plaque-gaz-4f-60', label: 'Plaque gaz 4 feux 60', group: 'Cuisine', sub: 'Plaques', brand: 'Leroy Merlin / Castorama', palette: 'hob-gas', w: 0.59, d: 0.52, h: 0.06, elevation: 0.90, free: true, note: '59×52', cost: 229, color: '#b9bfc5' },
  { kind: 'cui-plaque-gaz-5f-75', label: 'Plaque gaz 5 feux 75', group: 'Cuisine', sub: 'Plaques', brand: 'Leroy Merlin / IKEA', palette: 'hob-gas', w: 0.75, d: 0.52, h: 0.06, elevation: 0.90, free: true, note: '75×52', cost: 369, color: '#b9bfc5' },
  { kind: 'cui-plaque-mixte-60', label: 'Plaque mixte 60', group: 'Cuisine', sub: 'Plaques', brand: 'Castorama / Brico Dépôt', palette: 'hob-glass', w: 0.59, d: 0.52, h: 0.06, elevation: 0.90, free: true, note: '59×52', cost: 349, color: '#1b1e22' },

  // Hottes aspirantes (murales et îlots)
  { kind: 'cui-hotte-60', label: 'Hotte cheminée 60', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'hood-finish', w: 0.60, d: 0.48, h: 0.65, elevation: 1.60, mount: 'wall', note: '60×48', cost: 240, color: '#b4bac0' },
  { kind: 'cui-hotte-90', label: 'Hotte cheminée 90', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'hood-finish', w: 0.90, d: 0.50, h: 0.65, elevation: 1.60, mount: 'wall', note: '90×50', cost: 340, color: '#b4bac0' },
  { kind: 'cui-hotte-casquette-60', label: 'Hotte casquette 60', group: 'Cuisine', sub: 'Hottes', brand: 'Brico Dépôt / Castorama', palette: 'hood-finish', w: 0.60, d: 0.50, h: 0.14, elevation: 1.55, mount: 'wall', note: '60×50', cost: 79, color: '#f1f2f0' },
  { kind: 'cui-hotte-tiroir-60', label: 'Hotte télescopique 60', group: 'Cuisine', sub: 'Hottes', brand: 'IKEA / Leroy Merlin', palette: 'hood-finish', w: 0.60, d: 0.44, h: 0.18, elevation: 1.55, mount: 'wall', note: '60×44', cost: 149, color: '#b4bac0' },
  { kind: 'cui-hotte-groupe-52', label: 'Groupe filtrant 52', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama', palette: 'hood-finish', w: 0.52, d: 0.29, h: 0.25, elevation: 1.55, mount: 'wall', note: '52×29', cost: 189, color: '#b4bac0' },
  { kind: 'cui-hotte-inclinee-60', label: 'Hotte inclinée 60', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama', palette: 'hood-glass', w: 0.60, d: 0.42, h: 0.82, elevation: 1.50, mount: 'wall', note: '60×42', cost: 269, color: '#1f2328' },
  { kind: 'cui-hotte-inclinee-90', label: 'Hotte inclinée 90', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / IKEA', palette: 'hood-glass', w: 0.90, d: 0.42, h: 0.85, elevation: 1.50, mount: 'wall', note: '90×42', cost: 349, color: '#1f2328' },
  { kind: 'cui-hotte-ilot-90', label: 'Hotte îlot 90', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama', palette: 'hood-finish', w: 0.90, d: 0.60, h: 0.80, elevation: 1.70, mount: 'ceiling', free: true, note: '90×60', cost: 549, color: '#b4bac0' },
  { kind: 'cui-hotte-ilot-cyl-40', label: 'Hotte îlot cylindre', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama', palette: 'hood-glass', w: 0.40, d: 0.40, h: 0.85, elevation: 1.65, mount: 'ceiling', free: true, note: 'Ø 40', cost: 479, color: '#1f2328' },
  { kind: 'cui-hotte-plafond-90', label: 'Hotte plafond 90', group: 'Cuisine', sub: 'Hottes', brand: 'Leroy Merlin / Castorama', palette: 'hood-glass', w: 0.90, d: 0.60, h: 0.08, elevation: 2.42, mount: 'ceiling', free: true, note: '90×60', cost: 690, color: '#eff0ec' },

  // Électroménager
  { kind: 'cui-plaque-60', label: 'Bloc cuisson 60', group: 'Cuisine', sub: 'Électro', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.60, d: 0.60, h: 0.90, note: '60×60', cost: 420, color: '#eceae4' },
  { kind: 'cui-plaque-80', label: 'Bloc cuisson 80', group: 'Cuisine', sub: 'Électro', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 0.80, d: 0.60, h: 0.90, note: '80×60', cost: 590, color: '#eceae4' },
  { kind: 'cui-cuisiniere-90', label: 'Piano de cuisson', group: 'Cuisine', sub: 'Électro', brand: 'Leroy Merlin / Castorama', palette: 'appliance', w: 0.90, d: 0.60, h: 0.90, note: '90×60', cost: 1250, color: '#2e3338' },
  { kind: 'cui-lv-60', label: 'Lave-vaisselle 60', group: 'Cuisine', sub: 'Électro', brand: 'IKEA / Leroy Merlin / Castorama', palette: 'appliance', w: 0.60, d: 0.60, h: 0.85, note: '60×60', cost: 490, color: '#d8dce0' },
  { kind: 'cui-lv-45', label: 'Lave-vaisselle 45', group: 'Cuisine', sub: 'Électro', brand: 'IKEA / Leroy Merlin / Castorama', palette: 'appliance', w: 0.45, d: 0.60, h: 0.85, note: '45×60', cost: 440, color: '#d8dce0' },
  { kind: 'cui-frigo-60', label: 'Frigo combiné', group: 'Cuisine', sub: 'Électro', brand: 'IKEA / Leroy Merlin / Castorama', palette: 'appliance', w: 0.60, d: 0.65, h: 1.95, note: '60×65', cost: 650, color: '#d6d9dc' },
  { kind: 'cui-frigo-us', label: 'Frigo américain', group: 'Cuisine', sub: 'Électro', brand: 'IKEA / Leroy Merlin / Castorama', palette: 'appliance', w: 0.91, d: 0.72, h: 1.79, note: '91×72', cost: 1390, color: '#454a50' },
  { kind: 'cui-cave-vin-30', label: 'Cave à vin encastr.', group: 'Cuisine', sub: 'Électro', brand: 'Leroy Merlin / Castorama', palette: 'appliance', w: 0.30, d: 0.58, h: 0.87, note: '30×58', cost: 490, color: '#24272c' },

  // Îlots & Plans
  { kind: 'cui-ilot-120', label: 'Îlot compact 120', group: 'Cuisine', sub: 'Îlots & Plans', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 1.20, d: 0.90, h: 0.90, free: true, note: '120×90', cost: 980, color: '#394b55' },
  { kind: 'cui-ilot-180', label: 'Îlot snack 180', group: 'Cuisine', sub: 'Îlots & Plans', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 1.80, d: 0.95, h: 0.90, free: true, note: '180×95', cost: 1650, color: '#394b55' },
  { kind: 'cui-ilot-240', label: 'Grand îlot 240', group: 'Cuisine', sub: 'Îlots & Plans', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 2.40, d: 1.00, h: 0.90, free: true, note: '240×100', cost: 2350, color: '#394b55' },
  { kind: 'cui-peninsule-180', label: 'Péninsule 180', group: 'Cuisine', sub: 'Îlots & Plans', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 1.80, d: 0.65, h: 0.90, note: '180×65', cost: 1150, color: '#eceae4' },
];
