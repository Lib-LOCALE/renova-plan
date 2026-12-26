import type { CatalogEntry } from './catalog';

/** Aménagements extérieurs, végétation, détente et garage. */
export const CATALOG_GARDEN: CatalogEntry[] = [
  // Annexes
  { kind: 'ext-abri-bois', label: 'Abri bois compact', group: 'Jardin', sub: 'Annexes', palette: 'garden-wood', w: 2.4, d: 2.0, h: 2.25, free: true, note: '240×200', cost: 1450, color: '#b89264' },
  { kind: 'ext-pergola', label: 'Pergola bioclimatique', group: 'Jardin', sub: 'Annexes', palette: 'garden-alu', w: 4.0, d: 3.0, h: 2.5, free: true, canopy: true, note: '400×300', cost: 3800, color: '#363d44' },
  { kind: 'ext-carport', label: 'Carport 1 voiture', group: 'Jardin', sub: 'Annexes', palette: 'garden-alu', w: 5.2, d: 3.2, h: 2.4, free: true, canopy: true, note: '520×320', cost: 2600, color: '#363d44' },
  { kind: 'ext-serre', label: 'Serre de jardin', group: 'Jardin', sub: 'Annexes', palette: 'garden-alu', w: 3.0, d: 2.2, h: 2.2, free: true, note: '300×220', cost: 1100, color: '#3d5442' },
  { kind: 'ext-abri-buches', label: 'Abri bûches', group: 'Jardin', sub: 'Annexes', palette: 'garden-wood', w: 1.8, d: 0.7, h: 1.6, free: true, note: '180×70', cost: 220, color: '#b89264' },

  // Piscine & Détente
  { kind: 'ext-spa', label: 'Spa / Jacuzzi', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-wood', w: 2.1, d: 2.1, h: 0.9, free: true, note: '210×210', cost: 5200, color: '#686d72' },
  { kind: 'ext-transat', label: 'Bain de soleil', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-fabric', w: 0.72, d: 1.95, h: 0.38, free: true, note: '72×195', cost: 180, color: '#ebe5d8' },
  { kind: 'ext-parasol', label: 'Parasol déporté', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-fabric', w: 3.0, d: 3.0, h: 2.5, free: true, canopy: true, note: '300×300', cost: 320, color: '#9a8f82' },
  { kind: 'ext-salon-jardin', label: 'Salon de jardin', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-fabric', w: 2.4, d: 1.8, h: 0.78, free: true, note: '240×180', cost: 890, color: '#3f444a' },
  { kind: 'ext-table-jardin', label: 'Table de jardin', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-wood', w: 2.0, d: 1.0, h: 0.75, free: true, note: '200×100', cost: 540, color: '#8e5b38' },
  { kind: 'ext-barbecue', label: 'Barbecue / Plancha', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-alu', w: 1.3, d: 0.6, h: 1.15, free: true, note: '130×60', cost: 490, color: '#222529' },
  { kind: 'ext-douche-solaire', label: 'Douche solaire', group: 'Jardin', sub: 'Piscine & Détente', palette: 'garden-alu', w: 0.45, d: 0.45, h: 2.15, free: true, cost: 190, color: '#363d44' },

  // Végétation
  { kind: 'ext-arbre', label: 'Arbre feuillu', group: 'Jardin', sub: 'Végétation', w: 3.2, d: 3.2, h: 4.2, free: true, cost: 180, color: '#558b4e' },
  { kind: 'ext-sapin', label: 'Conifère / Cyprès', group: 'Jardin', sub: 'Végétation', w: 1.6, d: 1.6, h: 4.0, free: true, cost: 120, color: '#3a6b43' },
  { kind: 'ext-olivier', label: 'Olivier', group: 'Jardin', sub: 'Végétation', w: 1.8, d: 1.8, h: 2.2, free: true, cost: 290, color: '#7d9470' },
  { kind: 'ext-buisson', label: 'Massif / Buisson', group: 'Jardin', sub: 'Végétation', w: 1.2, d: 1.2, h: 0.85, free: true, cost: 65, color: '#649956' },
  { kind: 'ext-potager', label: 'Carré potager bois', group: 'Jardin', sub: 'Végétation', palette: 'garden-wood', w: 1.6, d: 1.0, h: 0.45, free: true, note: '160×100', cost: 140, color: '#b89264' },

  // Garage & Accès
  { kind: 'ext-voiture', label: 'Voiture berline', group: 'Jardin', sub: 'Garage & Accès', palette: 'car-paint', w: 4.4, d: 1.85, h: 1.48, free: true, note: '440×185', cost: 0, color: '#7f8790' },
  { kind: 'ext-suv', label: 'Voiture SUV / Break', group: 'Jardin', sub: 'Garage & Accès', palette: 'car-paint', w: 4.7, d: 1.92, h: 1.68, free: true, note: '470×192', cost: 0, color: '#2d4a6e' },
  { kind: 'ext-velo', label: 'Vélo', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-alu', w: 1.75, d: 0.6, h: 1.05, free: true, cost: 0, color: '#363d44' },
  { kind: 'ext-etabli', label: 'Établi de garage', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-wood', w: 1.6, d: 0.65, h: 0.88, free: false, note: '160×65', cost: 320, color: '#b89264' },
  { kind: 'ext-boite-lettres', label: 'Boîte aux lettres', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-alu', w: 0.35, d: 0.42, h: 1.25, free: true, cost: 95, color: '#363d44' },
  { kind: 'ext-recup-eau', label: "Récupérateur d'eau", group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-alu', w: 0.7, d: 0.55, h: 1.55, free: false, cost: 160, color: '#3d5442' },
  { kind: 'ext-cache-poubelle', label: 'Cache-poubelles ×2', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-wood', w: 1.45, d: 0.82, h: 1.22, free: true, cost: 280, color: '#b89264' },
  { kind: 'ext-borne-lum', label: 'Borne lumineuse', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-alu', w: 0.16, d: 0.16, h: 0.75, free: true, cost: 85, color: '#363d44' },
  { kind: 'ext-balancoire', label: 'Portique balançoire', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-wood', w: 2.8, d: 1.9, h: 2.25, free: true, cost: 390, color: '#c79563' },
  { kind: 'ext-trampoline', label: 'Trampoline Ø 3 m', group: 'Jardin', sub: 'Garage & Accès', palette: 'garden-alu', w: 3.0, d: 3.0, h: 2.4, free: true, note: 'Ø 3 m', cost: 340, color: '#222529' },
];
