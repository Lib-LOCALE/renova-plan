import type { CatalogEntry } from './catalog';

/** Appareillages électriques conformes aux hauteurs NF C 15-100 (Legrand Céliane/Dooxie, Schneider Odace, IKEA, Leroy Merlin). */
export const CATALOG_ELEC: CatalogEntry[] = [
  // Prises
  { kind: 'elec-prise', label: 'Prise 2P+T', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 18, color: '#f5f5f2' },
  { kind: 'elec-prise-double', label: 'Double prise 2P+T', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.16, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 28, color: '#f5f5f2' },
  { kind: 'elec-prise-triple', label: 'Triple prise 2P+T', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.23, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 38, color: '#f5f5f2' },
  { kind: 'elec-prise-quadruple', label: 'Quadruple prise 2P+T', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.30, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 49, color: '#f5f5f2' },
  { kind: 'elec-prise-plan', label: 'Prise plan travail ×2', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.16, d: 0.04, h: 0.09, elevation: 1.15, mount: 'wall', note: 'H 115', cost: 32, color: '#f5f5f2' },
  { kind: 'elec-prise-plan-angle', label: 'Bloc prises angle plan', group: 'Électricité', sub: 'Prises', brand: 'Leroy Merlin / Castorama', palette: 'elec-plate', w: 0.10, d: 0.10, h: 0.24, elevation: 0.90, free: true, note: 'H 90', cost: 45, color: '#a8aeb4' },
  { kind: 'elec-prise-escamotable', label: 'Bloc prises plan encastré', group: 'Électricité', sub: 'Prises', brand: 'Leroy Merlin / Castorama', palette: 'elec-plate', w: 0.11, d: 0.11, h: 0.04, elevation: 0.90, free: true, note: 'Ø 11', cost: 59, color: '#25292e' },
  { kind: 'elec-prise-usb', label: 'Prise 2P+T + USB', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 0.70, mount: 'wall', note: 'H 70', cost: 34, color: '#f5f5f2' },
  { kind: 'elec-prise-ip44', label: 'Prise étanche IP44', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.05, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 24, color: '#e8eaec' },
  { kind: 'elec-prise-32a', label: 'Prise 32 A (cuisson)', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.10, d: 0.05, h: 0.10, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 45, color: '#f5f5f2' },
  { kind: 'elec-sortie-cable', label: 'Sortie de câble', group: 'Électricité', sub: 'Prises', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 18, color: '#f5f5f2' },

  // Interrupteurs
  { kind: 'elec-inter', label: 'Interrupteur simple', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 16, color: '#f5f5f2' },
  { kind: 'elec-inter-double', label: 'Double interrupteur', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 22, color: '#f5f5f2' },
  { kind: 'elec-va-et-vient', label: 'Va-et-vient', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 20, color: '#f5f5f2' },
  { kind: 'elec-inter-temoin', label: 'Interrupteur voyant', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 24, color: '#f5f5f2' },
  { kind: 'elec-inter-detecteur', label: 'Détecteur mouvement', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 42, color: '#f5f5f2' },
  { kind: 'elec-variateur', label: 'Variateur lumineux', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 45, color: '#f5f5f2' },
  { kind: 'elec-volet', label: 'Inter. volet roulant', group: 'Électricité', sub: 'Interrupteurs', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 1.10, mount: 'wall', note: 'H 110', cost: 32, color: '#f5f5f2' },

  // Réseau & Tableau
  { kind: 'elec-rj45', label: 'Prise RJ45', group: 'Électricité', sub: 'Réseau & Tableau', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 26, color: '#f5f5f2' },
  { kind: 'elec-tv', label: 'Prise TV / Coax', group: 'Électricité', sub: 'Réseau & Tableau', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.09, d: 0.04, h: 0.09, elevation: 0.30, mount: 'wall', note: 'H 30', cost: 24, color: '#f5f5f2' },
  { kind: 'elec-thermostat', label: 'Thermostat', group: 'Électricité', sub: 'Réseau & Tableau', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.12, d: 0.04, h: 0.10, elevation: 1.50, mount: 'wall', note: 'H 150', cost: 85, color: '#f5f5f2' },
  { kind: 'elec-borne-irve', label: 'Borne recharge VE 7,4 kW', group: 'Électricité', sub: 'Réseau & Tableau', brand: 'Legrand / Castorama', palette: 'elec-plate', w: 0.24, d: 0.12, h: 0.36, elevation: 1.20, mount: 'wall', note: 'H 120', cost: 690, color: '#ecebe6' },
  { kind: 'panel', label: 'Tableau électrique', group: 'Électricité', sub: 'Réseau & Tableau', brand: 'Legrand / Schneider', palette: 'elec-plate', w: 0.60, d: 0.15, h: 0.90, elevation: 1.05, mount: 'wall', note: '60×90', cost: 950, color: '#dfe1e3' },

  // Éclairage & VMC
  { kind: 'elec-applique', label: 'Applique murale', group: 'Électricité', sub: 'Éclairage & VMC', brand: 'IKEA / Leroy Merlin Inspire', palette: 'ikea-lamp', w: 0.18, d: 0.12, h: 0.22, elevation: 1.85, mount: 'wall', note: 'H 185', cost: 55, color: '#f5f5f2' },
  { kind: 'elec-plafonnier', label: 'Plafonnier', group: 'Électricité', sub: 'Éclairage & VMC', brand: 'IKEA / Leroy Merlin Inspire', palette: 'ikea-lamp', w: 0.30, d: 0.30, h: 0.08, elevation: 2.42, mount: 'ceiling', free: true, note: 'Ø 30', cost: 65, color: '#f5f5f2' },
  { kind: 'elec-suspension', label: 'Suspension Ø 38', group: 'Électricité', sub: 'Éclairage & VMC', brand: 'IKEA / Leroy Merlin Inspire', palette: 'ikea-lamp', w: 0.38, d: 0.38, h: 0.32, elevation: 2.05, mount: 'ceiling', free: true, note: 'Ø 38', cost: 79, color: '#3d4147' },
  { kind: 'elec-rail-spots', label: 'Rail 3 spots plafond', group: 'Électricité', sub: 'Éclairage & VMC', brand: 'IKEA / Leroy Merlin Inspire', palette: 'ikea-lamp', w: 1.00, d: 0.12, h: 0.14, elevation: 2.36, mount: 'ceiling', free: true, note: '100×12', cost: 65, color: '#222529' },
  { kind: 'elec-spot', label: 'Spot LED encastré', group: 'Électricité', sub: 'Éclairage & VMC', brand: 'Leroy Merlin / Castorama', palette: 'elec-plate', w: 0.12, d: 0.12, h: 0.03, elevation: 2.47, mount: 'ceiling', free: true, note: 'Ø 12', cost: 25, color: '#e8eaec' },
  { kind: 'elec-vmc', label: 'Bouche VMC', group: 'Électricité', sub: 'Éclairage & VMC', brand: 'Leroy Merlin / Castorama', palette: 'elec-plate', w: 0.16, d: 0.16, h: 0.04, elevation: 2.46, mount: 'ceiling', free: true, note: 'Ø 16', cost: 35, color: '#f5f5f2' },
];
