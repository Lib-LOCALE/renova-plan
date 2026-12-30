/** Modèle de projet RenovaPlan. Toutes les longueurs sont en mètres. x vers l'est, y vers le sud. */
export interface Pt {
  x: number;
  y: number;
}

export type Status = 'existing' | 'demolish' | 'new';
export type Phase = 'before' | 'site' | 'after';
export type WallKind = 'exterior' | 'bearing' | 'partition' | 'party' | 'low-wall' | 'fence' | 'hedge';
export type OpeningKind =
  | 'door'
  | 'double-door'
  | 'sliding-door'
  | 'passage'
  | 'entry-door'
  | 'garage-door'
  | 'window'
  | 'french-window'
  | 'bay-window'
  | 'gate'
  | 'sliding-gate'
  | 'wicket';
export type FloorMaterial = 'oak' | 'tile' | 'slate' | 'concrete' | 'terracotta' | 'carpet' | 'vinyl';
export type OutdoorSurface = 'grass' | 'wood-deck' | 'stone' | 'gravel' | 'asphalt' | 'paving' | 'soil' | 'water';
export type StairShape = 'straight' | 'quarter' | 'half';
export type RoofKind = 'gable' | 'hip' | 'shed' | 'flat';
export type Funding = 'eco-ptz' | 'bank' | 'cash' | 'aid' | 'none';
export type WorkState = 'idea' | 'quote' | 'signed' | 'done';

export interface Level {
  id: string;
  name: string;
  elevation: number;
  height: number;
  slab: number;
}

/** Revêtement d'une face de mur : « paint:#rrggbb », un matériau ou « tex:id ». */
export interface WallCover {
  key: string;
  /** Bande de pose, depuis le sol (crédence, soubassement). Par défaut, toute la hauteur. */
  bottom?: number;
  top?: number;
}

/** Motif photographié par l'utilisateur, répété sur un sol ou un mur. */
export interface Texture {
  id: string;
  name: string;
  src: string;
  aspect: number;
  /** Largeur réelle du motif, en mètres. */
  width: number;
  /** Prix au m². */
  price: number;
}

export interface Wall {
  id: string;
  level: string;
  a: Pt;
  b: Pt;
  thickness: number;
  height?: number;
  kind: WallKind;
  status: Status;
  name?: string;
  /** Faces qui ne touchent aucune pièce : façades. */
  covers?: { front?: WallCover; back?: WallCover };
}

export interface Opening {
  id: string;
  wall: string;
  /** Distance du point a du mur au centre de l'ouverture. */
  offset: number;
  width: number;
  height: number;
  sill: number;
  kind: OpeningKind;
  status: Status;
  flip?: boolean;
  hinge?: boolean;
  tag?: string;
  note?: string;
}

export interface Room {
  id: string;
  level: string;
  name: string;
  points: Pt[];
  material: FloorMaterial;
  color: string;
  /** Sens de pose du sol, en degrés. */
  floorAngle?: number;
  /** Motif personnel posé au sol à la place du matériau. */
  floorTexture?: string;
  /** Revêtement de tous les murs de la pièce. */
  wall?: string;
  /** Murs traités à part, par identifiant de mur. */
  covers?: Record<string, WallCover>;
  ceiling?: number;
  status: Status;
  /** Finitions à refaire. Sans précision : tout le sol et les murs d'une pièce créée, rien dans une pièce existante. */
  redo?: { floor?: boolean; walls?: boolean; ceiling?: boolean };
  /** Surface de référence (annonce, diagnostic) pour contrôler le relevé. */
  referenceArea?: number;
}

export type LampTone = 'warm' | 'neutral' | 'cool';

/** Réglages d'une lampe ; absents, elle est allumée avec la puissance de son modèle. */
export interface Light {
  off?: boolean;
  lumens?: number;
  tone?: LampTone;
}

export interface Item {
  id: string;
  level: string;
  kind: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  /** Hauteur de pose depuis le sol en mètres (défaut 0). */
  elevation?: number;
  rotation: number;
  status: Status;
  color?: string;
  label?: string;
  cost?: number;
  /** Objet 3D importé qui remplace la forme du catalogue. */
  model?: string;
  light?: Light;
  /** Lampes commandées par cet interrupteur ; absent, celles de sa pièce. */
  controls?: string[];
}

/** Objet 3D importé (GLB, OBJ, Sweet Home 3D), réduit à l'essentiel et gardé dans le projet. */
export interface Model3d {
  id: string;
  name: string;
  w: number;
  d: number;
  h: number;
  /** Une partie par couleur, la plus étendue d'abord : triangles sur 16 bits dans un cube de côté 1, en base64. */
  parts: { color: string; glass?: boolean; data: string }[];
  /** Contours vus de dessus, dans un carré de côté 1 centré sur zéro. */
  outline: Pt[][];
}

export interface Stair {
  id: string;
  level: string;
  x: number;
  y: number;
  w: number;
  d: number;
  rotation: number;
  shape: StairShape;
  steps: number;
  flip?: boolean;
  status: Status;
  /** Limite l'escalier au plan ou à la maquette quand les deux lectures diffèrent. */
  view?: '2d' | '3d';
  /** Perce le plancher du dessus (oui par défaut). */
  well?: boolean;
  /** Garde-corps autour de la trémie (oui par défaut). */
  guard?: boolean;
}

export interface Dimension {
  id: string;
  level: string;
  a: Pt;
  b: Pt;
  offset: number;
  label?: string;
  flag?: boolean;
  only?: 'before' | 'after';
}

export interface Note {
  id: string;
  level: string;
  x: number;
  y: number;
  text: string;
  flag?: boolean;
}

export interface Roof {
  id: string;
  level: string;
  x: number;
  y: number;
  w: number;
  d: number;
  kind: RoofKind;
  ridge: 'x' | 'y';
  rise: number;
  overhang: number;
  color: string;
  /** Hauteur de pose depuis le sol du niveau ; par défaut, le haut du niveau. */
  base?: number;
  /** Monopente : côté bas inversé. */
  flip?: boolean;
  /** Couverture à refaire, comptée au budget. */
  redo?: boolean;
}

export interface Underlay {
  level: string;
  src: string;
  x: number;
  y: number;
  /** Largeur de l'image en mètres. */
  width: number;
  aspect: number;
  opacity: number;
  visible: boolean;
}

export interface WorkItem {
  id: string;
  lot: string;
  label: string;
  amount: number;
  rge: boolean;
  artisan: string;
  funding: Funding;
  state: WorkState;
  /** Taux de TVA compris dans le montant (défaut : celui du budget). */
  vat?: number;
  /** Partie du métré remplacée par ce devis : clé d'une ligne, ou « lot:Sols » pour un lot entier. */
  covers?: string;
  note?: string;
}

export interface Plot {
  points: Pt[];
  surface: OutdoorSurface;
  name?: string;
}

export interface OutdoorZone {
  id: string;
  name: string;
  points: Pt[];
  surface: OutdoorSurface;
  status: Status;
  /** Profondeur d'une piscine ('water') en mètres (défaut 1.5). */
  depth?: number;
  /** Surélévation par rapport au terrain naturel en mètres (défaut 0.02). */
  elevation?: number;
  color?: string;
}

export interface Budget {
  /** Chutes ajoutées aux sols, en pourcentage. */
  waste: number;
  /** TVA des travaux, en pourcentage. Tous les prix sont TTC. */
  vat: number;
  /** Ajoute aux devis le métré qu'aucun devis ne remplace. */
  plan: boolean;
}

export interface Prices {
  demolishWall: number;
  newPartition: number;
  newBearing: number;
  paint: number;
  ceiling: number;
  flooring: Record<FloorMaterial, number>;
  outdoor: Record<OutdoorSurface, number>;
  /** Revêtements muraux, par matériau. */
  walls: Record<string, number>;
  lowWall: number;
  fence: number;
  hedge: number;
  gate: number;
  slidingGate: number;
  wicket: number;
  door: number;
  window: number;
  roofing: number;
}

/** Angle 3D gardé, avec la lumière et l'état du chantier du moment. */
export interface View {
  id: string;
  name: string;
  mode: 'level' | 'model' | 'exploded' | 'exterior' | 'top' | 'walk';
  level: string;
  phase: Phase;
  cut: number;
  hour: number;
  season: 'winter' | 'mid' | 'summer';
  night?: boolean;
  eye: [number, number, number];
  target: [number, number, number];
  thumb: string;
}

/** Photo de chantier, posée à l'endroit où elle a été prise. */
export interface Photo {
  id: string;
  name: string;
  /** Jour de la prise de vue, AAAA-MM-JJ. */
  date: string;
  level: string;
  /** Endroit sur le plan ; absent tant que la photo n'est pas épinglée. */
  at?: Pt;
  note?: string;
  aspect: number;
  thumb: string;
  /** Pleine taille : présente seulement dans le fichier enregistré. */
  src?: string;
}

/** Unité des cotes ; les longueurs restent en mètres dans le projet. */
export type DimUnit = 'm' | 'cm' | 'ft';

export interface Project {
  format: 'renovaplan';
  version: 2;
  name: string;
  /** Degrés entre le haut du plan et le nord vrai, dans le sens des aiguilles d'une montre. */
  north: number;
  /** Latitude du terrain, connue après la recherche d'une parcelle. */
  latitude?: number;
  dimUnit: DimUnit;
  levels: Level[];
  walls: Wall[];
  openings: Opening[];
  rooms: Room[];
  plot?: Plot;
  zones: OutdoorZone[];
  items: Item[];
  stairs: Stair[];
  dims: Dimension[];
  notes: Note[];
  roofs: Roof[];
  underlays: Underlay[];
  textures?: Texture[];
  models?: Model3d[];
  views?: View[];
  photos?: Photo[];
  works: WorkItem[];
  prices: Prices;
  budget: Budget;
}

export type EntityKind = 'wall' | 'opening' | 'room' | 'item' | 'stair' | 'dim' | 'note' | 'plot' | 'zone';
export interface Ref {
  kind: EntityKind;
  id: string;
}

export const DEFAULT_PRICES: Prices = {
  demolishWall: 55,
  newPartition: 62,
  newBearing: 180,
  paint: 24,
  ceiling: 26,
  flooring: { oak: 68, tile: 62, slate: 85, concrete: 78, terracotta: 74, carpet: 34, vinyl: 42 },
  outdoor: { grass: 18, 'wood-deck': 145, stone: 130, gravel: 35, asphalt: 65, paving: 95, soil: 25, water: 650 },
  walls: { metro: 78, zellige: 135, tile: 68, slate: 92, terracotta: 84, brick: 72, slats: 88, concrete: 95 },
  lowWall: 160,
  fence: 110,
  hedge: 45,
  gate: 2400,
  slidingGate: 3200,
  wicket: 850,
  door: 340,
  window: 780,
  roofing: 165,
};

export const DEFAULT_BUDGET: Budget = { waste: 10, vat: 10, plan: true };

export function visibleIn(status: Status, phase: Phase): boolean {
  if (phase === 'site') return true;
  return phase === 'before' ? status !== 'new' : status !== 'demolish';
}

let counter = 0;
export function uid(prefix = 'e'): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}

export function emptyProject(name = 'Nouveau projet'): Project {
  return {
    format: 'renovaplan',
    version: 2,
    name,
    north: 0,
    dimUnit: 'm',
    levels: [{ id: 'l0', name: 'Rez-de-chaussée', elevation: 0, height: 2.5, slab: 0.2 }],
    walls: [],
    openings: [],
    rooms: [],
    zones: [],
    items: [],
    stairs: [],
    dims: [],
    notes: [],
    roofs: [],
    underlays: [],
    works: [],
    prices: structuredClone(DEFAULT_PRICES),
    budget: { ...DEFAULT_BUDGET },
  };
}
