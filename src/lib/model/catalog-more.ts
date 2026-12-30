import type { CatalogEntry } from './catalog';
import type { PaletteId } from './finishes';

/*
 * Produits relevés sur les fiches fabricants et enseignes (décembre 2026). Prix indicatifs.
 * Pour ajouter un article : une ligne suffit, `shape` désigne le dessin 2D/3D déjà existant à réutiliser.
 */
type Extra = Partial<Pick<CatalogEntry, 'elevation' | 'mount' | 'free' | 'note'>>;
const cm = (v: number) => String(Math.round(v * 100));

function range(group: CatalogEntry['group'], sub: string, brand: string, color: string, palette?: PaletteId) {
  return (kind: string, shape: string, label: string, w: number, d: number, h: number, cost: number, extra: Extra = {}): CatalogEntry => ({
    kind, shape, label, group, sub, brand, palette, w, d, h, cost, color, note: `${cm(w)}×${cm(d)}`, ...extra,
  });
}
const wall = (elevation: number): Extra => ({ elevation, mount: 'wall' });
const onTop: Extra = { elevation: 0.9, free: true };

// Bas METOD : caisson 80 + pieds 8 + plan 2,8 cm. La profondeur comprend la façade.
const metodBas = range('Cuisine', 'Bas', 'IKEA METOD', '#f2f2ee', 'kitchen-facade');
const metodHaut = range('Cuisine', 'Hauts', 'IKEA METOD', '#f2f2ee', 'kitchen-facade');
const metodCol = range('Cuisine', 'Colonnes', 'IKEA METOD', '#f2f2ee', 'kitchen-facade');
const metodAngle = range('Cuisine', 'Angles', 'IKEA METOD', '#f2f2ee', 'kitchen-facade');
const enhet = range('Cuisine', 'Bas', 'IKEA ENHET', '#f2f2ee', 'kitchen-facade');
const enhetHaut = range('Cuisine', 'Hauts', 'IKEA ENHET', '#f2f2ee', 'kitchen-facade');
const knoxhult = range('Cuisine', 'Hauts', 'IKEA KNOXHULT', '#f2f2ee', 'kitchen-facade');
const plan = range('Cuisine', 'Îlots & Plans', 'IKEA', '#c29b6f', 'kitchen-facade');
const evier = range('Cuisine', 'Éviers', 'Castorama GoodHome', '#b8bec4', 'hob-gas');
const evierLm = range('Cuisine', 'Éviers', 'Leroy Merlin', '#b8bec4', 'hob-gas');
const electro = range('Cuisine', 'Électro', 'Leroy Merlin / Castorama / Boulanger', '#f1f2f0', 'appliance');
const integrable = range('Cuisine', 'Électro', 'IKEA / Bosch / Indesit', '#f2f2ee', 'kitchen-facade');

const receveur = range('Bain', 'Douches', 'Leroy Merlin Sensea / Castorama / Brico Dépôt', '#f3f3ef', 'shower-tray');
const baignoire = range('Bain', 'Baignoires', 'Leroy Merlin / Castorama / Brico Dépôt', '#f4f4f1');
const remix = range('Bain', 'Vasques', 'Leroy Merlin Sensea Remix', '#f4f4f1', 'bath-furniture');
const imandra = range('Bain', 'Vasques', 'Castorama GoodHome Imandra', '#f4f4f1', 'bath-furniture');
const ikeaBain = range('Bain', 'Vasques', 'IKEA', '#f4f4f1', 'bath-furniture');
const rangement = range('Bain', 'Rangement & Miroirs', 'Leroy Merlin Sensea Remix', '#d6b892', 'bath-furniture');
const wc = range('Bain', 'WC & Chauffage', 'Castorama / Leroy Merlin / Geberit', '#f4f4f1');
const lavage = range('Bain', 'Lavage', 'Boulanger / Darty / Leroy Merlin', '#f1f2f0', 'appliance');

const ballon = range('Technique', 'Chauffe-eau', 'Thermor / Atlantic', '#f3f4f4');
const velis = range('Technique', 'Chauffe-eau', 'Ariston Velis', '#f3f4f4');
const chauffage = range('Technique', 'Chauffage', 'Brico Dépôt / Leroy Merlin', '#f1f2f0', 'towel-warmer');
const electrique = range('Technique', 'Chauffage', 'Thermor / Atlantic', '#f1f2f0', 'towel-warmer');
const poele = range('Technique', 'Chauffage', 'Brico Dépôt / Castorama', '#2b2d30');
const chaudiere = range('Technique', 'Chauffage', 'Saunier Duval / elm.leblanc', '#f3f4f4');
const clim = range('Technique', 'Clim & PAC', 'Daikin', '#f1f2f2');

export const CATALOG_MORE: CatalogEntry[] = [
  // ---------- Cuisine IKEA ----------
  metodBas('metod-bas-20', 'cui-bas-30', 'METOD bas 20', 0.2, 0.62, 0.91, 60),
  metodBas('metod-bas-30', 'cui-bas-30', 'METOD bas 30', 0.3, 0.62, 0.91, 70),
  metodBas('metod-bas-40', 'cui-bas-40', 'METOD bas 40', 0.4, 0.62, 0.91, 80),
  metodBas('metod-bas-60', 'cui-bas-60', 'METOD bas 60', 0.6, 0.62, 0.91, 95),
  metodBas('metod-bas-80', 'cui-bas-80', 'METOD bas 80', 0.8, 0.62, 0.91, 125),
  metodBas('metod-tiroirs-40', 'cui-bas-tiroirs-40', 'METOD tiroirs 40', 0.4, 0.62, 0.91, 165),
  metodBas('metod-tiroirs-60', 'cui-bas-tiroirs-60', 'METOD tiroirs 60', 0.6, 0.62, 0.91, 200),
  metodBas('metod-tiroirs-80', 'cui-bas-tiroirs-80', 'METOD tiroirs 80', 0.8, 0.62, 0.91, 245),
  metodBas('metod-four-60', 'cui-bas-four-60', 'METOD four 60', 0.6, 0.62, 0.91, 75),
  metodBas('metod-evier-60', 'cui-bas-evier-60', 'METOD évier 60', 0.6, 0.62, 0.91, 180),
  metodBas('metod-evier-80', 'cui-bas-evier-80', 'METOD évier 80', 0.8, 0.62, 0.91, 220),
  metodBas('metod-etroit-30', 'cui-bas-30', 'METOD peu profond 30', 0.3, 0.39, 0.91, 65),
  metodBas('metod-etroit-40', 'cui-bas-40', 'METOD peu profond 40', 0.4, 0.39, 0.91, 75),
  metodBas('metod-etroit-60', 'cui-bas-60', 'METOD peu profond 60', 0.6, 0.39, 0.91, 90),
  metodBas('metod-etroit-80', 'cui-bas-80', 'METOD peu profond 80', 0.8, 0.39, 0.91, 115),
  metodAngle('metod-angle-88', 'cui-angle-90', 'METOD angle 88×88', 0.88, 0.88, 0.91, 260),
  metodAngle('metod-angle-128', 'cui-angle-120', 'METOD angle 128', 1.28, 0.68, 0.91, 240),
  metodAngle('metod-haut-angle', 'cui-haut-angle', 'METOD angle haut 80', 0.68, 0.68, 0.8, 130, wall(1.45)),
  metodHaut('metod-haut-40-60', 'cui-haut-40', 'METOD haut 40 H60', 0.4, 0.39, 0.6, 50, wall(1.45)),
  metodHaut('metod-haut-60-60', 'cui-haut-60', 'METOD haut 60 H60', 0.6, 0.39, 0.6, 65, wall(1.45)),
  metodHaut('metod-haut-60-40', 'cui-haut-relevable-60', 'METOD haut 60 H40', 0.6, 0.39, 0.4, 60, wall(1.85)),
  metodHaut('metod-haut-40-80', 'cui-haut-40', 'METOD haut 40 H80', 0.4, 0.39, 0.8, 60, wall(1.45)),
  metodHaut('metod-haut-60-80', 'cui-haut-60', 'METOD haut 60 H80', 0.6, 0.39, 0.8, 75, wall(1.45)),
  metodHaut('metod-haut-80-80', 'cui-haut-80', 'METOD haut 80 H80', 0.8, 0.39, 0.8, 100, wall(1.45)),
  metodHaut('metod-haut-40-100', 'cui-haut-40', 'METOD haut 40 H100', 0.4, 0.39, 1, 75, wall(1.45)),
  metodHaut('metod-haut-60-100', 'cui-haut-60', 'METOD haut 60 H100', 0.6, 0.39, 1, 95, wall(1.45)),
  metodHaut('metod-haut-80-100', 'cui-haut-80', 'METOD haut 80 H100', 0.8, 0.39, 1, 125, wall(1.45)),
  metodCol('metod-col-40-200', 'cui-col-garde-40', 'METOD colonne 40', 0.4, 0.62, 2.08, 190),
  metodCol('metod-col-60-200', 'cui-col-garde-60', 'METOD colonne 60', 0.6, 0.62, 2.08, 230),
  metodCol('metod-col-60-220', 'cui-col-garde-60', 'METOD colonne 60 haute', 0.6, 0.62, 2.28, 250),
  metodCol('metod-col-four-200', 'cui-col-four-60', 'METOD colonne four', 0.6, 0.62, 2.08, 220),
  metodCol('metod-col-frigo-200', 'cui-col-frigo-60', 'METOD colonne frigo', 0.6, 0.62, 2.08, 210),
  metodCol('metod-demi-col-140', 'cui-demi-col-60', 'METOD demi-colonne', 0.6, 0.62, 1.48, 170),
  enhet('enhet-bas-40', 'cui-bas-40', 'ENHET bas 40', 0.4, 0.62, 0.91, 75),
  enhet('enhet-bas-60', 'cui-bas-60', 'ENHET bas 60', 0.6, 0.62, 0.91, 90),
  enhet('enhet-tiroirs-60', 'cui-bas-tiroirs-60', 'ENHET tiroirs 60', 0.6, 0.62, 0.91, 150),
  enhet('enhet-evier-60', 'cui-bas-evier-60', 'ENHET évier 60', 0.6, 0.62, 0.91, 150),
  enhetHaut('enhet-haut-60', 'cui-haut-60', 'ENHET haut 60', 0.6, 0.32, 0.75, 65, wall(1.45)),
  knoxhult('knoxhult-haut-60', 'cui-haut-60', 'KNOXHULT haut 60', 0.6, 0.31, 0.75, 50, wall(1.45)),
  knoxhult('knoxhult-haut-120', 'cui-haut-80', 'KNOXHULT haut 120', 1.2, 0.31, 0.75, 90, wall(1.45)),
  // Plans seuls : à poser au-dessus d'un lave-vaisselle ou d'un vide entre deux caissons.
  plan('plan-60', 'x-plan', 'Plan de travail 60', 0.6, 0.635, 0.038, 45, wall(0.87)),
  plan('plan-120', 'x-plan', 'Plan de travail 120', 1.2, 0.635, 0.038, 85, wall(0.87)),
  plan('plan-186', 'x-plan', 'Plan de travail 186', 1.86, 0.635, 0.038, 129, wall(0.87)),
  evier('evier-1b-76', 'x-evier', 'Évier inox 1 bac', 0.76, 0.435, 0.02, 60, onTop),
  evier('evier-1b-101', 'x-evier', 'Évier céramique 1 bac', 1.01, 0.53, 0.02, 220, onTop),
  evierLm('evier-1b-86', 'x-evier', 'Évier résine 1 bac', 0.86, 0.5, 0.02, 130, onTop),
  evierLm('evier-2b-116', 'x-evier', 'Évier inox 2 bacs', 1.16, 0.5, 0.02, 90, onTop),
  electro('frigo-table-top', 'fridge', 'Frigo table top', 0.55, 0.58, 0.85, 200),
  electro('congelateur-60', 'fridge', 'Congélateur armoire', 0.6, 0.65, 1.86, 650),
  electro('cuisiniere-50', 'x-cuisiniere', 'Cuisinière 50', 0.5, 0.6, 0.85, 400),
  electro('cuisiniere-60', 'x-cuisiniere', 'Cuisinière 60', 0.6, 0.6, 0.85, 550),
  electro('micro-ondes', 'x-micro-ondes', 'Micro-ondes posé', 0.49, 0.37, 0.28, 100, onTop),
  integrable('lv-integrable-60', 'x-facade', 'Lave-vaiss. intégré 60', 0.6, 0.58, 0.82, 450),
  integrable('lv-integrable-45', 'x-facade', 'Lave-vaiss. intégré 45', 0.45, 0.58, 0.82, 430),

  // ---------- Salle de bain ----------
  receveur('bac-100x100', 'sdb-bac-90x90', 'Receveur 100×100', 1, 1, 0.04, 230),
  receveur('bac-120x70', 'sdb-bac-120x80', 'Receveur 120×70', 1.2, 0.7, 0.04, 240),
  receveur('bac-140x70', 'sdb-bac-120x80', 'Receveur 140×70', 1.4, 0.7, 0.04, 280),
  receveur('bac-160x70', 'sdb-bac-120x80', 'Receveur 160×70', 1.6, 0.7, 0.04, 330),
  receveur('bac-160x80', 'sdb-bac-120x80', 'Receveur 160×80', 1.6, 0.8, 0.04, 360),
  receveur('bac-180x80', 'sdb-bac-120x80', 'Receveur 180×80', 1.8, 0.8, 0.04, 430),
  receveur('bac-180x90', 'sdb-bac-120x80', 'Receveur 180×90', 1.8, 0.9, 0.04, 460),
  baignoire('baignoire-140x70', 'sdb-baignoire-150', 'Baignoire 140×70', 1.4, 0.7, 0.57, 190),
  baignoire('baignoire-170x70', 'sdb-baignoire-170', 'Baignoire 170×70', 1.7, 0.7, 0.57, 190),
  baignoire('baignoire-150x75-g', 'x-baignoire-asym-g', 'Bain-douche 150 gauche', 1.5, 0.75, 0.56, 260),
  baignoire('baignoire-150x75-d', 'x-baignoire-asym-d', 'Bain-douche 150 droite', 1.5, 0.75, 0.56, 260),
  baignoire('baignoire-160x90-g', 'x-baignoire-asym-g', 'Asymétrique 160 gauche', 1.6, 0.9, 0.58, 180),
  baignoire('baignoire-160x90-d', 'x-baignoire-asym-d', 'Asymétrique 160 droite', 1.6, 0.9, 0.58, 180),
  baignoire('baignoire-ilot-172', 'sdb-baignoire-ilot-170', 'Îlot ovale 170×72', 1.7, 0.72, 0.65, 700, { free: true }),
  remix('remix-45', 'sdb-vasque-susp-60', 'Remix 45 peu profond', 0.45, 0.33, 0.58, 190, wall(0.27)),
  remix('remix-60', 'sdb-vasque-susp-60', 'Remix 60 peu profond', 0.6, 0.33, 0.58, 260, wall(0.27)),
  remix('remix-90', 'sdb-vasque-susp-80', 'Remix 90 suspendu', 0.9, 0.48, 0.58, 380, wall(0.27)),
  imandra('imandra-60-slim', 'sdb-vasque-susp-60', 'Imandra 60 peu profond', 0.6, 0.36, 0.6, 210, wall(0.25)),
  imandra('imandra-60-pose', 'sdb-vasque-60', 'Imandra 60 à poser', 0.6, 0.45, 0.82, 230),
  imandra('imandra-80', 'sdb-vasque-susp-80', 'Imandra 80 suspendu', 0.8, 0.45, 0.6, 290, wall(0.25)),
  imandra('imandra-100', 'sdb-vasque-susp-80', 'Imandra 100 suspendu', 1, 0.45, 0.6, 350, wall(0.25)),
  ikeaBain('enhet-lavabo-64', 'sdb-vasque-susp-60', 'ENHET lavabo 64', 0.64, 0.43, 0.65, 200, wall(0.2)),
  ikeaBain('havback-102', 'sdb-vasque-susp-80', 'HAVBÄCK lavabo 102', 1.02, 0.49, 0.77, 450, wall(0.1)),
  rangement('remix-demi-colonne', 'sdb-colonne-30', 'Remix demi-colonne', 0.3, 0.33, 1.15, 150, wall(0.6)),
  wc('wc-pmr', 'sdb-wc-compact', 'WC surélevé PMR', 0.37, 0.675, 0.88, 200),
  wc('bati-support', 'x-bati', 'Bâti-support seul', 0.5, 0.12, 1.12, 180),
  lavage('lave-linge-top', 'x-lave-linge-top', 'Lave-linge top 40', 0.4, 0.6, 0.89, 450),
  lavage('lave-linge-60', 'washer', 'Lave-linge hublot 60', 0.6, 0.6, 0.85, 450),
  lavage('seche-linge-60', 'washer', 'Sèche-linge 60', 0.6, 0.6, 0.85, 500),

  // ---------- Chauffe-eau ----------
  ballon('ballon-50', 'x-ballon', 'Ballon 50 L', 0.505, 0.53, 0.575, 270, { ...wall(1.5), note: '50 L' }),
  ballon('ballon-100', 'x-ballon', 'Ballon 100 L étroit', 0.513, 0.53, 0.835, 330, { ...wall(1.35), note: '100 L' }),
  ballon('ballon-100-compact', 'x-ballon', 'Ballon 100 L compact', 0.567, 0.585, 0.77, 330, { ...wall(1.4), note: '100 L' }),
  ballon('ballon-150', 'x-ballon', 'Ballon 150 L étroit', 0.513, 0.53, 1.155, 390, { ...wall(1.05), note: '150 L' }),
  ballon('ballon-150-compact', 'x-ballon', 'Ballon 150 L compact', 0.567, 0.585, 1.03, 390, { ...wall(1.15), note: '150 L' }),
  ballon('ballon-200', 'x-ballon', 'Ballon 200 L étroit', 0.513, 0.53, 1.475, 460, { ...wall(0.75), note: '200 L' }),
  ballon('ballon-200-compact', 'x-ballon', 'Ballon 200 L compact', 0.567, 0.585, 1.245, 460, { ...wall(0.95), note: '200 L' }),
  ballon('ballon-plat-40', 'x-ballon-plat', 'Ballon plat 40 L', 0.49, 0.3, 0.765, 450, { ...wall(1.4), note: '40 L' }),
  ballon('ballon-plat-65', 'x-ballon-plat', 'Ballon plat 65 L', 0.49, 0.3, 1.09, 520, { ...wall(1.1), note: '65 L' }),
  ballon('ballon-plat-80', 'x-ballon-plat', 'Ballon plat 80 L', 0.49, 0.3, 1.3, 590, { ...wall(0.9), note: '80 L' }),
  ballon('ballon-plat-100', 'x-ballon-plat', 'Ballon plat 100 L', 0.55, 0.3, 1.24, 680, { ...wall(0.95), note: '100 L' }),
  velis('velis-45', 'x-ballon-plat', 'Velis plat 45 L', 0.506, 0.275, 0.776, 330, { ...wall(1.4), note: '45 L' }),
  velis('velis-65', 'x-ballon-plat', 'Velis plat 65 L', 0.506, 0.275, 1.066, 390, { ...wall(1.1), note: '65 L' }),
  velis('velis-80', 'x-ballon-plat', 'Velis plat 80 L', 0.506, 0.275, 1.251, 440, { ...wall(0.95), note: '80 L' }),
  ballon('ballon-h-100', 'x-ballon-h', 'Ballon horizontal 100 L', 0.86, 0.56, 0.54, 420, { ...wall(1.85), note: '100 L' }),
  ballon('ballon-h-150', 'x-ballon-h', 'Ballon horizontal 150 L', 1.16, 0.56, 0.54, 480, { ...wall(1.85), note: '150 L' }),
  ballon('ballon-h-200', 'x-ballon-h', 'Ballon horizontal 200 L', 1.47, 0.56, 0.54, 560, { ...wall(1.85), note: '200 L' }),
  ballon('ballon-socle-150', 'x-ballon', 'Ballon socle 150 L', 0.575, 0.64, 1.015, 440, { note: '150 L' }),
  ballon('ballon-socle-250', 'x-ballon', 'Ballon socle 250 L', 0.575, 0.64, 1.51, 600, { note: '250 L' }),
  ballon('ballon-socle-300', 'x-ballon', 'Ballon socle 300 L', 0.575, 0.64, 1.765, 680, { note: '300 L' }),
  ballon('ballon-evier-10', 'x-ballon-plat', 'Sous évier 10 L', 0.255, 0.264, 0.449, 150, { note: '10 L' }),
  ballon('ballon-evier-15', 'x-ballon', 'Sous évier 15 L', 0.338, 0.338, 0.4, 170, { note: '15 L' }),
  ballon('ballon-evier-30', 'x-ballon', 'Sur évier 30 L', 0.338, 0.338, 0.623, 210, { ...wall(1.45), note: '30 L' }),
  ballon('thermo-100', 'x-ballon-thermo', 'Thermodynamique 100 L', 0.522, 0.538, 1.234, 1700, { ...wall(1), note: '100 L' }),
  ballon('thermo-150', 'x-ballon-thermo', 'Thermodynamique 150 L', 0.539, 0.538, 1.53, 1900, { ...wall(0.7), note: '150 L' }),
  ballon('thermo-200', 'x-ballon-thermo', 'Thermodynamique 200 L', 0.602, 0.691, 1.69, 2300, { note: '200 L' }),
  ballon('thermo-250', 'x-ballon-thermo', 'Thermodynamique 250 L', 0.602, 0.691, 1.93, 2500, { note: '250 L' }),

  // ---------- Chauffage, climatisation ----------
  chaudiere('chaudiere-murale', 'x-chaudiere', 'Chaudière gaz murale', 0.418, 0.344, 0.74, 2200, wall(1.3)),
  chaudiere('chaudiere-compacte', 'x-chaudiere', 'Chaudière compacte', 0.395, 0.285, 0.665, 1900, wall(1.3)),
  chaudiere('chaudiere-ballon', 'x-chaudiere', 'Chaudière + ballon', 0.47, 0.58, 0.892, 3000, wall(1.1)),
  chauffage('radiateur-eau-60', 'radiator', 'Radiateur eau 60', 0.6, 0.1, 0.6, 110, { ...wall(0.14), note: '60×60' }),
  chauffage('radiateur-eau-80', 'radiator', 'Radiateur eau 80', 0.8, 0.1, 0.6, 135, { ...wall(0.14), note: '80×60' }),
  chauffage('radiateur-eau-100', 'radiator', 'Radiateur eau 100', 1, 0.1, 0.6, 160, { ...wall(0.14), note: '100×60' }),
  chauffage('radiateur-eau-120', 'radiator', 'Radiateur eau 120', 1.2, 0.1, 0.6, 190, { ...wall(0.14), note: '120×60' }),
  electrique('radiateur-elec-1500', 'x-panneau', 'Radiateur élec. 1500 W', 0.93, 0.11, 0.565, 450, { ...wall(0.15), note: '1500 W' }),
  electrique('radiateur-elec-2000', 'x-panneau', 'Radiateur élec. 2000 W', 1.205, 0.11, 0.615, 600, { ...wall(0.15), note: '2000 W' }),
  electrique('radiateur-elec-vertical', 'x-panneau', 'Radiateur vertical 1500 W', 0.609, 0.146, 1.504, 900, { ...wall(0.15), note: '1500 W' }),
  poele('poele-granules', 'x-poele-granules', 'Poêle à granulés 7,5 kW', 0.47, 0.476, 0.899, 1090),
  poele('poele-granules-plat', 'x-poele-granules', 'Poêle extra-plat 5,4 kW', 0.55, 0.26, 0.73, 1100),
  clim('clim-80', 'heat-pump', 'Clim murale 3,5 kW', 0.804, 0.252, 0.298, 900, wall(2.05)),
  clim('clim-ext-74', 'outdoor-unit', 'Groupe ext. compact', 0.74, 0.343, 0.556, 900),
  clim('clim-ext-92', 'outdoor-unit', 'Groupe ext. 3,5 kW', 0.923, 0.367, 0.61, 1300),

  // ---------- Plomberie ----------
  { kind: 'eau-arrivee', shape: 'x-round', label: 'Arrivée d’eau', group: 'Technique', sub: 'Plomberie', w: 0.1, d: 0.1, h: 0.4, note: 'Compteur ou colonne', cost: 90, color: '#4f86b8' },
  { kind: 'eau-chute', shape: 'x-round', label: 'Chute d’eaux usées', group: 'Technique', sub: 'Plomberie', w: 0.12, d: 0.12, h: 2.5, note: 'Ø 100', cost: 160, color: '#9aa1a6' },
];
