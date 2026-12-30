import type { FloorMaterial, Opening, OpeningKind, OutdoorSurface, WallKind } from './types';
import { CATALOG_ELEC } from './catalog-elec';
import { CATALOG_KITCHEN } from './catalog-kitchen';
import { CATALOG_BATH } from './catalog-bath';
import { CATALOG_IKEA } from './catalog-ikea';
import { CATALOG_MORE } from './catalog-more';
import { CATALOG_GARDEN } from './catalog-garden';
import { PALETTES, type Finish, type PaletteId } from './finishes';

export interface CatalogEntry {
  kind: string;
  /** Dessin 2D/3D d'un autre article à réutiliser aux dimensions de celui-ci. */
  shape?: string;
  label: string;
  group: 'Mes meubles' | 'Séjour' | 'Cuisine' | 'Chambre' | 'Bain' | 'Bureau' | 'Électricité' | 'Technique' | 'Jardin' | 'Structure';
  /** Lot de travaux au budget, à la place des achats. */
  lot?: string;
  sub?: string;
  brand?: string;
  palette?: PaletteId;
  w: number;
  d: number;
  h: number;
  elevation?: number;
  mount?: 'floor' | 'wall' | 'ceiling';
  free?: boolean;
  /** Structure couvrante (pergola, carport, parasol) : autorise le passage d'objets dessous. */
  canopy?: boolean;
  note?: string;
  cost: number;
  color: string;
}

const more = (g: CatalogEntry['group']) => CATALOG_MORE.filter((c) => c.group === g);

/** Anciens meubles retirés du tiroir : les projets déjà enregistrés les affichent encore. */
export const CATALOG_RETIRED: CatalogEntry[] = [
  { kind: 'bed-perso', label: 'Lit double (perso)', group: 'Mes meubles', w: 1.6, d: 2.0, h: 0.56, cost: 0, color: '#8ba6ad' },
  { kind: 'cododo', label: 'Cododo bébé', group: 'Mes meubles', w: 0.93, d: 0.69, h: 0.81, cost: 0, color: '#7d7a73' },
  { kind: 'crate-nightstand', label: 'Chevet caisse bois', group: 'Mes meubles', w: 0.42, d: 0.30, h: 0.32, elevation: 0.44, cost: 0, color: '#5c4028' },
  { kind: 'washer-perso', label: 'Lave-linge Samsung', group: 'Mes meubles', w: 0.60, d: 0.60, h: 0.85, cost: 0, color: '#f2f3f4' },
  { kind: 'dryer-perso', label: 'Sèche-linge Valberg', group: 'Mes meubles', w: 0.60, d: 0.62, h: 0.85, cost: 0, color: '#f4f5f6' },
  { kind: 'laundry-tower', label: 'Colonne lavage', group: 'Mes meubles', w: 0.60, d: 0.62, h: 1.72, cost: 0, color: '#f2f3f4' },
  { kind: 'tv-wood-stand', label: 'TV pied bois', group: 'Mes meubles', w: 1.00, d: 0.22, h: 1.65, cost: 0, color: '#4e3521' },
  { kind: 'piano-keyboard', label: 'Clavier sur pied', group: 'Mes meubles', w: 0.96, d: 0.36, h: 0.78, cost: 0, color: '#1e2126' },
  { kind: 'kallax-2x4', label: 'Kallax 2×4', group: 'Mes meubles', w: 0.77, d: 0.39, h: 1.47, cost: 0, color: '#f4f4f1' },
  { kind: 'metal-shelf', label: 'Étagère métal', group: 'Mes meubles', w: 0.90, d: 0.40, h: 1.80, cost: 0, color: '#1b5fa8' },
  { kind: 'baby-bed', label: 'Lit bébé barreaux', group: 'Mes meubles', w: 1.24, d: 0.66, h: 0.86, cost: 0, color: '#f4f4f1' },
  { kind: 'kallax-4x6', label: 'Mur Kallax 4×6', group: 'Mes meubles', w: 1.47, d: 0.39, h: 2.24, cost: 0, color: '#f4f4f1' },
  { kind: 'bamboo-rack', label: 'Portant bambou', group: 'Mes meubles', w: 0.80, d: 0.42, h: 1.35, cost: 0, color: '#c8a070' },
  { kind: 'changing-table', label: 'Table à langer', group: 'Mes meubles', w: 0.82, d: 0.54, h: 0.93, cost: 0, color: '#f4f4f1' },
  { kind: 'kids-bookcase', label: 'Biblio enfant', group: 'Mes meubles', w: 0.65, d: 0.28, h: 0.78, cost: 0, color: '#f4f4f1' },
  { kind: 'gaming-desk', label: 'Bureau double écran', group: 'Mes meubles', w: 1.60, d: 0.80, h: 0.75, cost: 0, color: '#5c4330' },
  { kind: 'indus-shelf-tall', label: 'Étagère indus haute', group: 'Mes meubles', w: 0.60, d: 0.35, h: 1.75, cost: 0, color: '#4d3626' },
  { kind: 'indus-bookcase-3', label: 'Biblio indus 3 col.', group: 'Mes meubles', w: 1.80, d: 0.35, h: 1.75, cost: 0, color: '#4d3626' },
  { kind: 'corner-sofa', label: "Canapé d'angle", group: 'Mes meubles', w: 2.65, d: 1.75, h: 0.85, cost: 0, color: '#d8d2c6' },
  { kind: 'tv-living-set', label: 'Meuble TV + TV 65"', group: 'Mes meubles', w: 1.80, d: 0.42, h: 1.78, cost: 0, color: '#9d7249' },
  { kind: 'indus-shelf-light', label: 'Étagère bois clair', group: 'Mes meubles', w: 1.00, d: 0.34, h: 1.05, cost: 0, color: '#d4b995' },
  { kind: 'wire-coffee-table', label: 'Table basse filaire', group: 'Mes meubles', w: 0.55, d: 0.55, h: 0.45, cost: 0, color: '#c9a67a' },
  { kind: 'high-chair', label: 'Chaise haute bois', group: 'Mes meubles', w: 0.46, d: 0.52, h: 0.85, cost: 0, color: '#d5b992' },
  { kind: 'dining-wood-set', label: 'Table bois chêne', group: 'Mes meubles', w: 1.60, d: 0.90, h: 0.76, cost: 0, color: '#c8a67b' },
  { kind: 'bar-stool', label: 'Tabouret de bar', group: 'Mes meubles', w: 0.42, d: 0.42, h: 0.98, cost: 0, color: '#24282d' },
];

export const CATALOG: CatalogEntry[] = [
  { kind: 'custom', label: 'Article sur mesure', group: 'Mes meubles', w: 0.6, d: 0.6, h: 0.9, cost: 0, color: '#d8d4ca' },
  { kind: 'sofa', label: 'Canapé', group: 'Séjour', sub: 'Canapés', palette: 'ikea-kivik', w: 2.2, d: 0.95, h: 0.82, cost: 950, color: '#6f7f8f' },
  { kind: 'armchair', label: 'Fauteuil', group: 'Séjour', sub: 'Fauteuils', palette: 'ikea-strandmon', w: 0.85, d: 0.85, h: 0.8, cost: 340, color: '#b5714b' },
  { kind: 'coffee-table', label: 'Table basse', group: 'Séjour', sub: 'Tables', palette: 'ikea-wood', w: 1.1, d: 0.6, h: 0.4, cost: 180, color: '#a97c50' },
  { kind: 'tv-unit', label: 'Meuble TV', group: 'Séjour', sub: 'Rangement & Déco', palette: 'ikea-besta', w: 1.8, d: 0.42, h: 0.5, cost: 290, color: '#40464d' },
  { kind: 'bookcase', label: 'Bibliothèque', group: 'Séjour', sub: 'Rangement & Déco', palette: 'ikea-billy', w: 1.2, d: 0.32, h: 2, cost: 260, color: '#c9a877' },
  { kind: 'dining-table', label: 'Table à manger', group: 'Séjour', sub: 'Tables', palette: 'ikea-oak-dark', w: 1.8, d: 0.9, h: 0.75, cost: 520, color: '#a97c50' },
  { kind: 'chair', label: 'Chaise', group: 'Séjour', sub: 'Chaises', palette: 'ikea-chair', w: 0.45, d: 0.48, h: 0.86, cost: 70, color: '#3f4750' },
  { kind: 'plant', label: 'Plante', group: 'Séjour', sub: 'Rangement & Déco', w: 0.5, d: 0.5, h: 1.3, cost: 60, color: '#4f8a55' },
  { kind: 'rug', label: 'Tapis', group: 'Séjour', sub: 'Rangement & Déco', palette: 'ikea-rug', w: 2, d: 1.4, h: 0.01, cost: 160, color: '#c9bba4' },
  ...CATALOG_IKEA.filter((c) => c.group === 'Séjour'),
  { kind: 'counter', label: 'Plan de travail', group: 'Cuisine', sub: 'Îlots & Plans', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 2.4, d: 0.62, h: 0.9, note: '240×62', cost: 2200, color: '#e8e6e0' },
  { kind: 'island', label: 'Îlot', group: 'Cuisine', sub: 'Îlots & Plans', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 1.8, d: 0.9, h: 0.92, free: true, note: '180×90', cost: 1800, color: '#34464f' },
  { kind: 'fridge', label: 'Réfrigérateur', group: 'Cuisine', sub: 'Électro', brand: 'IKEA / Leroy Merlin / Castorama', palette: 'appliance', w: 0.7, d: 0.68, h: 1.9, note: '70×68', cost: 780, color: '#d6d9dc' },
  { kind: 'hob', label: 'Cuisson et four', group: 'Cuisine', sub: 'Électro', brand: 'Leroy Merlin / Brico Dépôt / Castorama', palette: 'appliance', w: 0.6, d: 0.62, h: 0.9, note: '60×62', cost: 720, color: '#2d3136' },
  { kind: 'sink-unit', label: 'Évier', group: 'Cuisine', sub: 'Bas', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'kitchen-facade', w: 1.2, d: 0.62, h: 0.9, note: '120×62', cost: 420, color: '#e8e6e0' },
  ...CATALOG_KITCHEN,
  ...more('Cuisine'),
  { kind: 'bed-double', label: 'Lit double', group: 'Chambre', sub: 'Lits', palette: 'ikea-malm', w: 1.6, d: 2.05, h: 0.6, cost: 780, color: '#dfe3e8' },
  { kind: 'bed-single', label: 'Lit simple', group: 'Chambre', sub: 'Lits', palette: 'ikea-malm', w: 0.9, d: 2, h: 0.55, cost: 340, color: '#dfe3e8' },
  { kind: 'wardrobe', label: 'Armoire', group: 'Chambre', sub: 'Dressings PAX', palette: 'ikea-pax', w: 1.8, d: 0.6, h: 2.2, cost: 620, color: '#c9bba4' },
  { kind: 'nightstand', label: 'Chevet', group: 'Chambre', sub: 'Commodes', palette: 'ikea-malm', w: 0.45, d: 0.4, h: 0.5, cost: 80, color: '#a97c50' },
  { kind: 'dresser', label: 'Commode', group: 'Chambre', sub: 'Commodes', palette: 'ikea-malm', w: 1, d: 0.48, h: 0.85, cost: 210, color: '#c9a877' },
  ...CATALOG_IKEA.filter((c) => c.group === 'Chambre'),
  { kind: 'basin', label: 'Meuble vasque', group: 'Bain', sub: 'Vasques', brand: 'Leroy Merlin Sensea / Castorama / Brico Dépôt', palette: 'bath-furniture', w: 0.9, d: 0.5, h: 0.85, note: '90×50', cost: 420, color: '#f0efea' },
  { kind: 'toilet', label: 'WC', group: 'Bain', sub: 'WC & Chauffage', brand: 'Leroy Merlin / Castorama / Brico Dépôt', w: 0.4, d: 0.68, h: 0.8, note: '40×68', cost: 380, color: '#f4f4f1' },
  { kind: 'handbasin', label: 'Lave-mains', group: 'Bain', sub: 'Vasques', brand: 'Leroy Merlin / Castorama / Brico Dépôt', palette: 'bath-furniture', w: 0.4, d: 0.25, h: 0.85, note: '40×25', cost: 150, color: '#f4f4f1' },
  { kind: 'shower', label: 'Douche', group: 'Bain', sub: 'Douches', brand: 'Leroy Merlin Sensea / Castorama / Brico Dépôt', palette: 'shower-tray', w: 1.2, d: 0.9, h: 2, note: '120×90', cost: 980, color: '#bcd6dc' },
  { kind: 'bathtub', label: 'Baignoire', group: 'Bain', sub: 'Baignoires', brand: 'Leroy Merlin / Castorama / Brico Dépôt', w: 1.7, d: 0.75, h: 0.58, note: '170×75', cost: 860, color: '#f4f4f1' },
  { kind: 'washer', label: 'Lave-linge', group: 'Bain', sub: 'Rangement & Miroirs', palette: 'appliance', w: 0.6, d: 0.6, h: 0.85, note: '60×60', cost: 480, color: '#e9ebec' },
  ...CATALOG_BATH,
  ...more('Bain'),
  { kind: 'desk', label: 'Bureau', group: 'Bureau', sub: 'Bureaux', palette: 'ikea-mittzon', w: 1.4, d: 0.7, h: 0.74, cost: 280, color: '#c9a877' },
  { kind: 'office-chair', label: 'Siège de bureau', group: 'Bureau', sub: 'Sièges', palette: 'ikea-office-chair', w: 0.6, d: 0.6, h: 1.05, cost: 190, color: '#30363c' },
  ...CATALOG_IKEA.filter((c) => c.group === 'Bureau'),
  ...CATALOG_ELEC,
  { kind: 'water-heater', shape: 'x-ballon', label: 'Ballon socle 200 L', group: 'Technique', sub: 'Chauffe-eau', brand: 'Thermor / Atlantic', w: 0.575, d: 0.64, h: 1.27, note: '200 L', cost: 520, color: '#f3f4f4' },
  { kind: 'heat-pump', label: 'Unité murale', group: 'Technique', sub: 'Clim & PAC', w: 0.9, d: 0.25, h: 0.3, elevation: 2.05, mount: 'wall', cost: 1200, color: '#f1f2f2' },
  { kind: 'outdoor-unit', label: 'Groupe extérieur', group: 'Technique', sub: 'Clim & PAC', w: 0.9, d: 0.35, h: 0.7, cost: 1600, color: '#c5c8ca' },
  { kind: 'radiator', label: 'Radiateur', group: 'Technique', sub: 'Chauffage', w: 0.9, d: 0.12, h: 0.6, elevation: 0.14, mount: 'wall', cost: 260, color: '#eceded' },
  { kind: 'stove', label: 'Poêle', group: 'Technique', sub: 'Chauffage', w: 0.55, d: 0.5, h: 1.1, cost: 1850, color: '#2b2d30' },
  ...more('Technique'),
  { kind: 'roof-window', shape: 'x-roof-window', label: 'Fenêtre de toit', group: 'Structure', sub: 'Toit', lot: 'Menuiseries', w: 0.78, d: 1.18, h: 0.1, elevation: 2.4, mount: 'ceiling', note: '78×118', cost: 890, color: '#3b4148' },
  { kind: 'guard-rail', shape: 'x-guard-rail', label: 'Garde-corps', group: 'Structure', lot: 'Menuiseries', w: 1.5, d: 0.05, h: 1, free: true, note: '150 cm', cost: 330, color: '#2f353a' },
  { kind: 'beam', shape: 'x-block', label: 'Poutre', group: 'Structure', lot: 'Gros œuvre', w: 3, d: 0.2, h: 0.25, elevation: 2.25, mount: 'ceiling', note: '20×25', cost: 420, color: '#a97c50' },
  { kind: 'post-square', shape: 'x-block', label: 'Poteau carré', group: 'Structure', lot: 'Gros œuvre', w: 0.2, d: 0.2, h: 2.5, free: true, note: '20×20', cost: 260, color: '#d9d5cb' },
  { kind: 'post-round', shape: 'x-round', label: 'Poteau rond', group: 'Structure', lot: 'Gros œuvre', w: 0.25, d: 0.25, h: 2.5, free: true, note: 'Ø 25', cost: 280, color: '#d9d5cb' },
  { kind: 'false-ceiling', shape: 'x-block', label: 'Faux plafond', group: 'Structure', lot: 'Plâtrerie', w: 3, d: 2, h: 0.12, elevation: 2.35, mount: 'ceiling', note: '3 × 2 m', cost: 390, color: '#f4f2ec' },
  { kind: 'boxing', shape: 'x-block', label: 'Coffrage', group: 'Structure', lot: 'Plâtrerie', w: 0.4, d: 0.3, h: 2.5, note: '40×30', cost: 180, color: '#f0eee7' },
  { kind: 'half-wall', shape: 'x-block', label: 'Muret intérieur', group: 'Structure', lot: 'Plâtrerie', w: 1.2, d: 0.1, h: 1.1, free: true, note: '120×10', cost: 160, color: '#f0eee7' },
  { kind: 'niche', shape: 'x-niche', label: 'Niche murale', group: 'Structure', lot: 'Plâtrerie', w: 0.6, d: 0.14, h: 0.4, elevation: 1.2, mount: 'wall', note: '60×40', cost: 140, color: '#f0eee7' },
  { kind: 'platform', shape: 'x-block', label: 'Estrade', group: 'Structure', lot: 'Plâtrerie', w: 2, d: 1.5, h: 0.17, note: '200×150', cost: 480, color: '#c9a877' },
  { kind: 'free-block', shape: 'x-block', label: 'Bloc libre', group: 'Structure', w: 1, d: 0.5, h: 1, free: true, note: 'Toutes cotes', cost: 0, color: '#d8d4ca' },
  { kind: 'free-round', shape: 'x-round', label: 'Cylindre libre', group: 'Structure', w: 0.6, d: 0.6, h: 1, free: true, note: 'Toutes cotes', cost: 0, color: '#d8d4ca' },
  { kind: 'free-wedge', shape: 'x-wedge', label: 'Pente libre', group: 'Structure', w: 1.2, d: 0.6, h: 0.8, free: true, note: 'Toutes cotes', cost: 0, color: '#d8d4ca' },
  ...CATALOG_GARDEN,
];

const BY_KIND = new Map([...CATALOG_RETIRED, ...CATALOG].map((c) => [c.kind, c]));
/** Un article inconnu (projet d'une version plus récente) devient un article sur mesure. */
export const catalogEntry = (kind: string): CatalogEntry => BY_KIND.get(kind) ?? CATALOG[0];
export const shapeOf = (kind: string): string => BY_KIND.get(kind)?.shape ?? kind;
/** Articles posés sur un support : plaque, évier, micro-ondes. */
export const restsOnTop = (kind: string): boolean => {
  const e = catalogEntry(kind);
  return !!e.free && !e.mount && (e.elevation ?? 0) > 0;
};
export const catalogFinishes = (kind: string): Finish[] => {
  const p = catalogEntry(kind).palette;
  return p ? PALETTES[p] : [];
};
export const isElectrical = (kind: string) => kind.startsWith('elec-') || kind === 'panel';
export const itemElevation = (it: { kind: string; elevation?: number }) => it.elevation ?? catalogEntry(it.kind).elevation ?? 0;
export const CATALOG_GROUPS = ['Mes meubles', 'Séjour', 'Cuisine', 'Chambre', 'Bain', 'Bureau', 'Électricité', 'Technique', 'Structure', 'Jardin'] as const;

export const OPENING_DEFAULTS: Record<OpeningKind, Pick<Opening, 'width' | 'height' | 'sill'> & { label: string }> = {
  door: { label: 'Porte', width: 0.83, height: 2.04, sill: 0 },
  'double-door': { label: 'Porte double', width: 1.4, height: 2.04, sill: 0 },
  'sliding-door': { label: 'Porte coulissante', width: 0.93, height: 2.04, sill: 0 },
  passage: { label: 'Passage libre', width: 0.9, height: 2.04, sill: 0 },
  'entry-door': { label: "Porte d'entrée", width: 0.9, height: 2.1, sill: 0 },
  'garage-door': { label: 'Porte de garage', width: 2.4, height: 2, sill: 0 },
  window: { label: 'Fenêtre', width: 1.2, height: 1.25, sill: 0.9 },
  'french-window': { label: 'Porte-fenêtre', width: 1.4, height: 2.15, sill: 0 },
  'bay-window': { label: 'Baie vitrée', width: 2.15, height: 2.15, sill: 0 },
  gate: { label: 'Portail battant', width: 3.5, height: 1.5, sill: 0 },
  'sliding-gate': { label: 'Portail coulissant', width: 3.5, height: 1.5, sill: 0 },
  wicket: { label: 'Portillon', width: 1.0, height: 1.5, sill: 0 },
};

export const isGlazedKind = (k: OpeningKind) => ['window', 'french-window', 'bay-window'].includes(k);
export const isGateKind = (k: OpeningKind) => k === 'gate' || k === 'sliding-gate' || k === 'wicket';
export const isDoorKind = (k: OpeningKind) => !isGlazedKind(k) && !isGateKind(k);

export const WALL_DEFAULTS: Record<WallKind, { label: string; thickness: number; height?: number }> = {
  exterior: { label: 'Mur extérieur', thickness: 0.25 },
  bearing: { label: 'Mur porteur', thickness: 0.2 },
  partition: { label: 'Cloison', thickness: 0.1 },
  party: { label: 'Mur mitoyen', thickness: 0.25 },
  'low-wall': { label: 'Murette', thickness: 0.2, height: 0.9 },
  fence: { label: 'Clôture', thickness: 0.08, height: 1.5 },
  hedge: { label: 'Haie', thickness: 0.5, height: 1.6 },
};

export const isOutdoorWall = (k: WallKind) => k === 'low-wall' || k === 'fence' || k === 'hedge';

export const OUTDOOR_SURFACES: { id: OutdoorSurface; label: string; code: string; color: string; planColor: string }[] = [
  { id: 'grass', label: 'Pelouse', code: 'EXT 01', color: '#8fa977', planColor: '#cfe0ba' },
  { id: 'wood-deck', label: 'Terrasse bois', code: 'EXT 02', color: '#b08458', planColor: '#dfc3a3' },
  { id: 'stone', label: 'Terrasse pierre', code: 'EXT 03', color: '#d4cbb9', planColor: '#e5dfd2' },
  { id: 'gravel', label: 'Gravier', code: 'EXT 04', color: '#c9c4b8', planColor: '#dedbd2' },
  { id: 'asphalt', label: 'Allée enrobé', code: 'EXT 05', color: '#5b6168', planColor: '#c3c7cc' },
  { id: 'paving', label: 'Pavés', code: 'EXT 06', color: '#96928b', planColor: '#d1cec8' },
  { id: 'soil', label: 'Potager / Massif', code: 'EXT 07', color: '#7a5d43', planColor: '#c7b29c' },
  { id: 'water', label: 'Piscine', code: 'EXT 08', color: '#38b6d4', planColor: '#8ad4e8' },
];
export const outdoorSurfaceInfo = (s: OutdoorSurface) => OUTDOOR_SURFACES.find((x) => x.id === s) ?? OUTDOOR_SURFACES[0];

export const MATERIALS: { id: FloorMaterial; label: string; code: string; color: string }[] = [
  { id: 'oak', label: 'Parquet chêne', code: 'SOL 01', color: '#c99f6e' },
  { id: 'tile', label: 'Carrelage clair', code: 'SOL 02', color: '#d8d6cf' },
  { id: 'slate', label: 'Ardoise', code: 'SOL 03', color: '#59636b' },
  { id: 'concrete', label: 'Béton ciré', code: 'SOL 04', color: '#a9abaa' },
  { id: 'terracotta', label: 'Terre cuite', code: 'SOL 05', color: '#bd6f4c' },
  { id: 'carpet', label: 'Moquette', code: 'SOL 06', color: '#8c93a3' },
  { id: 'vinyl', label: 'Sol souple', code: 'SOL 07', color: '#b9b09c' },
];

/** Teintes de pièces : un nuancier plutôt qu'une palette de thème. */
export const ROOM_CHIPS: { color: string; name: string; code: string }[] = [
  { color: '#f3c969', name: 'Maïs', code: 'N 101' },
  { color: '#f2a65a', name: 'Abricot', code: 'N 118' },
  { color: '#e9806e', name: 'Corail', code: 'N 124' },
  { color: '#d87f9f', name: 'Bruyère', code: 'N 136' },
  { color: '#a98ccf', name: 'Glycine', code: 'N 142' },
  { color: '#7f9fdc', name: 'Ardoise bleue', code: 'N 155' },
  { color: '#62b7d3', name: 'Lagon', code: 'N 163' },
  { color: '#5fbfa8', name: 'Céladon', code: 'N 170' },
  { color: '#8cc06b', name: 'Tilleul', code: 'N 178' },
  { color: '#c2c46a', name: 'Olive', code: 'N 186' },
  { color: '#cdb596', name: 'Lin', code: 'N 193' },
  { color: '#b4bcc4', name: 'Zinc', code: 'N 199' },
];

export const chipFor = (color: string) => ROOM_CHIPS.find((c) => c.color === color);
