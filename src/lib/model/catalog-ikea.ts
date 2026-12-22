import type { CatalogEntry } from './catalog';

/** Meubles IKEA France (dimensions réelles en mètres et coloris existants). */
export const CATALOG_IKEA: CatalogEntry[] = [
  // Séjour — Canapés (9)
  { kind: 'ikea-kivik-2', label: 'KIVIK 2 places', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-kivik', w: 1.90, d: 0.95, h: 0.83, note: '190×95', cost: 499, color: '#3f4348' },
  { kind: 'ikea-kivik-3', label: 'KIVIK 3 places', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-kivik', w: 2.28, d: 0.95, h: 0.83, note: '228×95', cost: 599, color: '#c5beb2' },
  { kind: 'ikea-kivik-meridienne', label: 'KIVIK méridienne', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-kivik', w: 2.80, d: 1.63, h: 0.83, note: '280×163', cost: 949, color: '#cfc4b0' },
  { kind: 'ikea-soderhamn-3', label: 'SÖDERHAMN 3 places', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-soderhamn', w: 1.98, d: 0.99, h: 0.83, note: '198×99', cost: 599, color: '#d5cdc0' },
  { kind: 'ikea-soderhamn-meridienne', label: 'SÖDERHAMN méridienne', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-soderhamn', w: 1.86, d: 1.51, h: 0.83, note: '186×151', cost: 749, color: '#7e8287' },
  { kind: 'ikea-friheten', label: 'FRIHETEN angle conv.', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-friheten', w: 2.30, d: 1.51, h: 0.86, note: '230×151', cost: 549, color: '#4b4f54' },
  { kind: 'ikea-landskrona-2', label: 'LANDSKRONA 2 places', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-landskrona', w: 1.64, d: 0.89, h: 0.78, note: '164×89', cost: 549, color: '#4e5257' },
  { kind: 'ikea-landskrona-3', label: 'LANDSKRONA 3 places', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-landskrona', w: 2.04, d: 0.89, h: 0.78, note: '204×89', cost: 699, color: '#2c4a3e' },
  { kind: 'ikea-klippan', label: 'KLIPPAN 2 places', group: 'Séjour', sub: 'Canapés', brand: 'IKEA', palette: 'ikea-klippan', w: 1.77, d: 0.88, h: 0.66, note: '177×88', cost: 279, color: '#6b7075' },

  // Séjour — Fauteuils (4)
  { kind: 'ikea-strandmon', label: 'STRANDMON oreilles', group: 'Séjour', sub: 'Fauteuils', brand: 'IKEA', palette: 'ikea-strandmon', w: 0.82, d: 0.96, h: 1.01, note: '82×96', cost: 249, color: '#4b4f54' },
  { kind: 'ikea-poang', label: 'POÄNG fauteuil', group: 'Séjour', sub: 'Fauteuils', brand: 'IKEA', palette: 'ikea-poang', w: 0.68, d: 0.82, h: 1.00, note: '68×82', cost: 129, color: '#d4c7b4' },
  { kind: 'ikea-ekenaset', label: 'EKENÄSET fauteuil', group: 'Séjour', sub: 'Fauteuils', brand: 'IKEA', palette: 'ikea-strandmon', w: 0.64, d: 0.78, h: 0.76, note: '64×78', cost: 199, color: '#c3b8a6' },
  { kind: 'ikea-repose-pieds', label: 'STRANDMON pouf', group: 'Séjour', sub: 'Fauteuils', brand: 'IKEA', palette: 'ikea-strandmon', w: 0.60, d: 0.40, h: 0.44, free: true, note: '60×40', cost: 79, color: '#4b4f54' },

  // Séjour — Tables (9)
  { kind: 'ikea-lack-basse', label: 'LACK table basse', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-wood', w: 0.90, d: 0.55, h: 0.45, free: true, note: '90×55', cost: 29, color: '#f2f1ed' },
  { kind: 'ikea-lack-carree', label: 'LACK table appoint', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-wood', w: 0.55, d: 0.55, h: 0.45, free: true, note: '55×55', cost: 13, color: '#2b2522' },
  { kind: 'ikea-stockholm-basse', label: 'STOCKHOLM basse', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-walnut', w: 1.80, d: 0.59, h: 0.40, free: true, note: '180×59', cost: 299, color: '#6c4e37' },
  { kind: 'ikea-fjallbo-basse', label: 'FJÄLLBO table basse', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-indus', w: 0.90, d: 0.54, h: 0.45, free: true, note: '90×54', cost: 79, color: '#38322d' },
  { kind: 'ikea-lisabo-140', label: 'LISABO table 140', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-ash', w: 1.40, d: 0.78, h: 0.74, free: true, note: '140×78', cost: 179, color: '#d3bc9a' },
  { kind: 'ikea-lisabo-ronde', label: 'LISABO table ronde', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-ash', w: 1.05, d: 1.05, h: 0.74, free: true, note: 'Ø 105', cost: 179, color: '#d3bc9a' },
  { kind: 'ikea-ekedalen-120', label: 'EKEDALEN extensible', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-wood', w: 1.20, d: 0.80, h: 0.75, free: true, note: '120×80', cost: 249, color: '#c9b18f' },
  { kind: 'ikea-morbylanga-220', label: 'MÖRBYLÅNGA chêne', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-oak-dark', w: 2.20, d: 1.00, h: 0.75, free: true, note: '220×100', cost: 699, color: '#6d5239' },
  { kind: 'ikea-norden-rabats', label: 'NORDEN table rabats', group: 'Séjour', sub: 'Tables', brand: 'IKEA', palette: 'ikea-birch', w: 1.52, d: 0.89, h: 0.74, free: true, note: '152×89', cost: 249, color: '#d9be95' },

  // Séjour — Chaises (4)
  { kind: 'ikea-odger-chaise', label: 'ODGER chaise', group: 'Séjour', sub: 'Chaises', brand: 'IKEA', palette: 'ikea-chair', w: 0.45, d: 0.51, h: 0.81, free: true, note: '45×51', cost: 89, color: '#3b3f44' },
  { kind: 'ikea-tobias-chaise', label: 'TOBIAS chaise', group: 'Séjour', sub: 'Chaises', brand: 'IKEA', palette: 'ikea-tobias', w: 0.55, d: 0.56, h: 0.82, free: true, note: '55×56', cost: 89, color: '#d9e4e8' },
  { kind: 'ikea-stefan-chaise', label: 'STEFAN chaise bois', group: 'Séjour', sub: 'Chaises', brand: 'IKEA', palette: 'ikea-wood', w: 0.42, d: 0.49, h: 0.90, free: true, note: '42×49', cost: 35, color: '#2b2522' },
  { kind: 'ikea-ekedalen-banc', label: 'EKEDALEN banc', group: 'Séjour', sub: 'Chaises', brand: 'IKEA', palette: 'ikea-wood', w: 1.05, d: 0.36, h: 0.45, free: true, note: '105×36', cost: 79, color: '#c9b18f' },

  // Séjour — Rangement & Déco (13)
  { kind: 'ikea-besta-tv-120', label: 'BESTÅ banc TV 120', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-besta', w: 1.20, d: 0.40, h: 0.38, note: '120×40', cost: 139, color: '#f2f1ed' },
  { kind: 'ikea-besta-tv-180', label: 'BESTÅ banc TV 180', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-besta', w: 1.80, d: 0.40, h: 0.38, note: '180×40', cost: 199, color: '#c9b18f' },
  { kind: 'ikea-besta-buffet-180', label: 'BESTÅ buffet 180', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-besta', w: 1.80, d: 0.40, h: 0.64, note: '180×40', cost: 299, color: '#464a4f' },
  { kind: 'ikea-fjallbo-tv', label: 'FJÄLLBO banc TV', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-indus', w: 1.50, d: 0.36, h: 0.54, note: '150×36', cost: 149, color: '#38322d' },
  { kind: 'ikea-billy-80', label: 'BILLY biblio 80', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-billy', w: 0.80, d: 0.28, h: 2.02, note: '80×28', cost: 59, color: '#f2f1ed' },
  { kind: 'ikea-billy-40', label: 'BILLY biblio 40', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-billy', w: 0.40, d: 0.28, h: 2.02, note: '40×28', cost: 39, color: '#c7ab84' },
  { kind: 'ikea-kallax-2x2', label: 'KALLAX 2×2', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-wood', w: 0.77, d: 0.39, h: 0.77, note: '77×39', cost: 45, color: '#f2f1ed' },
  { kind: 'ikea-kallax-4x4', label: 'KALLAX 4×4', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-wood', w: 1.47, d: 0.39, h: 1.47, note: '147×39', cost: 119, color: '#f2f1ed' },
  { kind: 'ikea-hemnes-vitrine', label: 'HEMNES vitrine', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-hemnes', w: 0.90, d: 0.37, h: 1.97, note: '90×37', cost: 349, color: '#eceae3' },
  { kind: 'ikea-vittsjo', label: 'VITTSJÖ étagère', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-indus', w: 1.00, d: 0.36, h: 1.75, note: '100×36', cost: 89, color: '#202327' },
  { kind: 'ikea-raskog', label: 'RÅSKOG desserte', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-raskog', w: 0.35, d: 0.45, h: 0.78, free: true, note: '35×45', cost: 39, color: '#222529' },
  { kind: 'ikea-hektar-lamp', label: 'HEKTAR lampadaire', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-lamp', w: 0.47, d: 0.47, h: 1.81, free: true, note: 'Ø 47', cost: 69, color: '#3d4147' },
  { kind: 'ikea-stoense-tapis', label: 'STOENSE tapis', group: 'Séjour', sub: 'Rangement & Déco', brand: 'IKEA', palette: 'ikea-rug', w: 2.40, d: 1.70, h: 0.015, free: true, note: '240×170', cost: 99, color: '#e6e1d7' },

  // Chambre (12)
  { kind: 'ikea-malm-lit-140', label: 'MALM lit 140×200', group: 'Chambre', sub: 'Lits', brand: 'IKEA', palette: 'ikea-malm', w: 1.56, d: 2.09, h: 1.00, note: '156×209', cost: 199, color: '#f2f1ed' },
  { kind: 'ikea-malm-lit-160', label: 'MALM lit 160×200', group: 'Chambre', sub: 'Lits', brand: 'IKEA', palette: 'ikea-malm', w: 1.76, d: 2.09, h: 1.00, note: '176×209', cost: 229, color: '#c9b18f' },
  { kind: 'ikea-malm-lit-180', label: 'MALM lit 180×200', group: 'Chambre', sub: 'Lits', brand: 'IKEA', palette: 'ikea-malm', w: 1.96, d: 2.09, h: 1.00, note: '196×209', cost: 279, color: '#2b2522' },
  { kind: 'ikea-hemnes-lit-160', label: 'HEMNES lit 160×200', group: 'Chambre', sub: 'Lits', brand: 'IKEA', palette: 'ikea-hemnes', w: 1.74, d: 2.11, h: 1.20, note: '174×211', cost: 299, color: '#eceae3' },
  { kind: 'ikea-malm-chevet', label: 'MALM chevet 2 tir.', group: 'Chambre', sub: 'Commodes', brand: 'IKEA', palette: 'ikea-malm', w: 0.40, d: 0.48, h: 0.55, note: '40×48', cost: 59, color: '#f2f1ed' },
  { kind: 'ikea-malm-commode-4', label: 'MALM commode 4 tir.', group: 'Chambre', sub: 'Commodes', brand: 'IKEA', palette: 'ikea-malm', w: 0.80, d: 0.48, h: 1.00, note: '80×48', cost: 129, color: '#f2f1ed' },
  { kind: 'ikea-malm-commode-6', label: 'MALM commode 6 tir.', group: 'Chambre', sub: 'Commodes', brand: 'IKEA', palette: 'ikea-malm', w: 1.60, d: 0.48, h: 0.78, note: '160×48', cost: 179, color: '#c9b18f' },
  { kind: 'ikea-hemnes-commode-3', label: 'HEMNES commode 3 tir.', group: 'Chambre', sub: 'Commodes', brand: 'IKEA', palette: 'ikea-hemnes', w: 1.08, d: 0.50, h: 0.96, note: '108×50', cost: 199, color: '#eceae3' },
  { kind: 'ikea-pax-100', label: 'PAX dressing 100', group: 'Chambre', sub: 'Dressings PAX', brand: 'IKEA', palette: 'ikea-pax', w: 1.00, d: 0.58, h: 2.36, note: '100×58', cost: 260, color: '#f2f1ed' },
  { kind: 'ikea-pax-150', label: 'PAX dressing 150', group: 'Chambre', sub: 'Dressings PAX', brand: 'IKEA', palette: 'ikea-pax', w: 1.50, d: 0.58, h: 2.36, note: '150×58', cost: 390, color: '#f2f1ed' },
  { kind: 'ikea-pax-200', label: 'PAX dressing 200', group: 'Chambre', sub: 'Dressings PAX', brand: 'IKEA', palette: 'ikea-pax', w: 2.00, d: 0.58, h: 2.36, note: '200×58', cost: 520, color: '#c9b18f' },
  { kind: 'ikea-pax-100-fin', label: 'PAX faible prof. 100', group: 'Chambre', sub: 'Dressings PAX', brand: 'IKEA', palette: 'ikea-pax', w: 1.00, d: 0.35, h: 2.36, note: '100×35', cost: 220, color: '#f2f1ed' },

  // Bureau (10)
  { kind: 'ikea-micke-105', label: 'MICKE bureau 105', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-wood', w: 1.05, d: 0.50, h: 0.75, note: '105×50', cost: 89, color: '#f2f1ed' },
  { kind: 'ikea-micke-142', label: 'MICKE bureau 142', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-wood', w: 1.42, d: 0.50, h: 0.75, note: '142×50', cost: 119, color: '#2b2522' },
  { kind: 'ikea-micke-angle', label: 'MICKE bureau angle', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-wood', w: 1.00, d: 1.00, h: 0.75, note: '100×100', cost: 169, color: '#f2f1ed' },
  { kind: 'ikea-alex-bureau', label: 'ALEX bureau 132', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-alex', w: 1.32, d: 0.58, h: 0.76, note: '132×58', cost: 149, color: '#f2f1ed' },
  { kind: 'ikea-mittzon-140', label: 'MITTZON bureau 140', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-mittzon', w: 1.40, d: 0.80, h: 0.74, note: '140×80', cost: 399, color: '#d8be96' },
  { kind: 'ikea-mittzon-160', label: 'MITTZON bureau 160', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-mittzon', w: 1.60, d: 0.80, h: 0.74, note: '160×80', cost: 449, color: '#f2f1ed' },
  { kind: 'ikea-lisabo-bureau', label: 'LISABO bureau', group: 'Bureau', sub: 'Bureaux', brand: 'IKEA', palette: 'ikea-ash', w: 1.18, d: 0.45, h: 0.74, note: '118×45', cost: 159, color: '#d3bc9a' },
  { kind: 'ikea-alex-caisson', label: 'ALEX caisson tiroirs', group: 'Bureau', sub: 'Rangement', brand: 'IKEA', palette: 'ikea-alex', w: 0.36, d: 0.58, h: 0.70, note: '36×58', cost: 79, color: '#f2f1ed' },
  { kind: 'ikea-markus', label: 'MARKUS siège bureau', group: 'Bureau', sub: 'Sièges', brand: 'IKEA', palette: 'ikea-office-chair', w: 0.62, d: 0.60, h: 1.35, free: true, note: '62×60', cost: 179, color: '#464a50' },
  { kind: 'ikea-matchspel', label: 'MATCHSPEL siège', group: 'Bureau', sub: 'Sièges', brand: 'IKEA', palette: 'ikea-office-chair', w: 0.66, d: 0.66, h: 1.32, free: true, note: '66×66', cost: 169, color: '#222529' },
];
