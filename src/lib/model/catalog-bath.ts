import type { CatalogEntry } from './catalog';

const BATH_BRAND = 'Leroy Merlin Sensea / Castorama / Brico Dépôt';

/** Équipements de salle de bain aux dimensions réelles Leroy Merlin Sensea, Castorama & Brico Dépôt. */
export const CATALOG_BATH: CatalogEntry[] = [
  // Receveurs / Bacs de douche extra-plats
  { kind: 'sdb-bac-70x70', label: 'Receveur 70×70', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.70, d: 0.70, h: 0.04, note: '70×70', cost: 140, color: '#f3f3ef' },
  { kind: 'sdb-bac-80x80', label: 'Receveur 80×80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.80, d: 0.80, h: 0.04, note: '80×80', cost: 165, color: '#f3f3ef' },
  { kind: 'sdb-bac-90x90', label: 'Receveur 90×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.90, d: 0.90, h: 0.04, note: '90×90', cost: 195, color: '#f3f3ef' },
  { kind: 'sdb-bac-100x80', label: 'Receveur 100×80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.00, d: 0.80, h: 0.04, note: '100×80', cost: 210, color: '#f3f3ef' },
  { kind: 'sdb-bac-120x80', label: 'Receveur 120×80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.20, d: 0.80, h: 0.04, note: '120×80', cost: 250, color: '#f3f3ef' },
  { kind: 'sdb-bac-120x90', label: 'Receveur 120×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.20, d: 0.90, h: 0.04, note: '120×90', cost: 275, color: '#f3f3ef' },
  { kind: 'sdb-bac-140x80', label: 'Receveur 140×80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.40, d: 0.80, h: 0.04, note: '140×80', cost: 310, color: '#f3f3ef' },
  { kind: 'sdb-bac-140x90', label: 'Receveur 140×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.40, d: 0.90, h: 0.04, note: '140×90', cost: 340, color: '#f3f3ef' },
  { kind: 'sdb-bac-160x90', label: 'Receveur 160×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.60, d: 0.90, h: 0.04, note: '160×90', cost: 390, color: '#f3f3ef' },
  { kind: 'sdb-bac-170x80', label: 'Receveur 170×80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.70, d: 0.80, h: 0.04, note: '170×80', cost: 410, color: '#f3f3ef' },
  { kind: 'sdb-bac-qdr-80', label: 'Bac quart rond 80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.80, d: 0.80, h: 0.04, note: '80×80', cost: 185, color: '#f3f3ef' },
  { kind: 'sdb-bac-qdr-90', label: 'Bac quart rond 90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.90, d: 0.90, h: 0.04, note: '90×90', cost: 220, color: '#f3f3ef' },

  // Douches italiennes complètes
  { kind: 'sdb-italienne-120x90', label: 'Italienne 120×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.20, d: 0.90, h: 2.00, note: '120×90', cost: 890, color: '#f3f3ef' },
  { kind: 'sdb-italienne-140x90', label: 'Italienne 140×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.40, d: 0.90, h: 2.00, note: '140×90', cost: 1050, color: '#f3f3ef' },
  { kind: 'sdb-italienne-160x90', label: 'Italienne 160×90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 1.60, d: 0.90, h: 2.00, note: '160×90', cost: 1220, color: '#f3f3ef' },

  // Cabines de douche fermées
  { kind: 'sdb-cabine-80', label: 'Cabine douche 80', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.80, d: 0.80, h: 2.10, note: '80×80', cost: 420, color: '#e8eff2' },
  { kind: 'sdb-cabine-90', label: 'Cabine douche 90', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.90, d: 0.90, h: 2.10, note: '90×90', cost: 490, color: '#e8eff2' },
  { kind: 'sdb-cabine-qdr-90', label: 'Cabine quart rond', group: 'Bain', sub: 'Douches', brand: BATH_BRAND, palette: 'shower-tray', w: 0.90, d: 0.90, h: 2.10, note: '90×90', cost: 540, color: '#e8eff2' },

  // Parois & Portes de douche
  { kind: 'sdb-paroi-80', label: 'Paroi fixe 80', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 0.80, d: 0.04, h: 2.00, elevation: 0.04, mount: 'wall', note: '80×200', cost: 190, color: '#bcd6dc' },
  { kind: 'sdb-paroi-90', label: 'Paroi fixe 90', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 0.90, d: 0.04, h: 2.00, elevation: 0.04, mount: 'wall', note: '90×200', cost: 210, color: '#bcd6dc' },
  { kind: 'sdb-paroi-100', label: 'Paroi fixe 100', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 1.00, d: 0.04, h: 2.00, elevation: 0.04, mount: 'wall', note: '100×200', cost: 235, color: '#bcd6dc' },
  { kind: 'sdb-paroi-120', label: 'Paroi fixe 120', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 1.20, d: 0.04, h: 2.00, elevation: 0.04, mount: 'wall', note: '120×200', cost: 275, color: '#bcd6dc' },
  { kind: 'sdb-paroi-verriere-120', label: 'Paroi verrière 120', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 1.20, d: 0.04, h: 2.00, elevation: 0.04, mount: 'wall', note: '120×200', cost: 350, color: '#262a2e' },
  { kind: 'sdb-porte-douche-90', label: 'Porte douche 90', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 0.90, d: 0.05, h: 1.95, elevation: 0.04, mount: 'wall', note: '90×195', cost: 260, color: '#bcd6dc' },
  { kind: 'sdb-pare-baignoire', label: 'Pare-baignoire 80', group: 'Bain', sub: 'Parois', brand: BATH_BRAND, w: 0.80, d: 0.04, h: 1.40, elevation: 0.58, mount: 'wall', note: '80×140', cost: 145, color: '#bcd6dc' },

  // Baignoires
  { kind: 'sdb-baignoire-150', label: 'Baignoire 150×70', group: 'Bain', sub: 'Baignoires', brand: BATH_BRAND, w: 1.50, d: 0.70, h: 0.58, note: '150×70', cost: 320, color: '#f4f4f1' },
  { kind: 'sdb-baignoire-160', label: 'Baignoire 160×70', group: 'Bain', sub: 'Baignoires', brand: BATH_BRAND, w: 1.60, d: 0.70, h: 0.58, note: '160×70', cost: 360, color: '#f4f4f1' },
  { kind: 'sdb-baignoire-170', label: 'Baignoire 170×75', group: 'Bain', sub: 'Baignoires', brand: BATH_BRAND, w: 1.70, d: 0.75, h: 0.58, note: '170×75', cost: 410, color: '#f4f4f1' },
  { kind: 'sdb-baignoire-180', label: 'Baignoire 180×80', group: 'Bain', sub: 'Baignoires', brand: BATH_BRAND, w: 1.80, d: 0.80, h: 0.58, note: '180×80', cost: 520, color: '#f4f4f1' },
  { kind: 'sdb-baignoire-angle-130', label: 'Baignoire angle 130', group: 'Bain', sub: 'Baignoires', brand: BATH_BRAND, w: 1.30, d: 1.30, h: 0.60, note: '130×130', cost: 640, color: '#f4f4f1' },
  { kind: 'sdb-baignoire-ilot-170', label: 'Baignoire îlot 170', group: 'Bain', sub: 'Baignoires', brand: BATH_BRAND, w: 1.70, d: 0.80, h: 0.60, free: true, note: '170×80', cost: 980, color: '#f6f6f3' },

  // Meubles vasque
  { kind: 'sdb-vasque-50', label: 'Vasque compacte 50', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.50, d: 0.39, h: 0.84, note: '50×39', cost: 185, color: '#d6b892' },
  { kind: 'sdb-vasque-60', label: 'Meuble vasque 60', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.60, d: 0.46, h: 0.84, note: '60×46', cost: 260, color: '#d6b892' },
  { kind: 'sdb-vasque-80', label: 'Meuble vasque 80', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.80, d: 0.46, h: 0.84, note: '80×46', cost: 340, color: '#d6b892' },
  { kind: 'sdb-vasque-100', label: 'Meuble vasque 100', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 1.00, d: 0.46, h: 0.84, note: '100×46', cost: 430, color: '#d6b892' },
  { kind: 'sdb-vasque-susp-60', label: 'Vasque suspendue 60', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.60, d: 0.46, h: 0.56, elevation: 0.30, mount: 'wall', note: '60×46', cost: 290, color: '#c59d70' },
  { kind: 'sdb-vasque-susp-80', label: 'Vasque suspendue 80', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.80, d: 0.46, h: 0.56, elevation: 0.30, mount: 'wall', note: '80×46', cost: 370, color: '#c59d70' },
  { kind: 'sdb-double-vasque-120', label: 'Double vasque 120', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 1.20, d: 0.46, h: 0.84, note: '120×46', cost: 590, color: '#d6b892' },
  { kind: 'sdb-double-vasque-140', label: 'Double vasque 140', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 1.40, d: 0.46, h: 0.84, note: '140×46', cost: 720, color: '#d6b892' },
  { kind: 'sdb-lave-mains-40', label: 'Lave-mains WC 40', group: 'Bain', sub: 'Vasques', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.40, d: 0.22, h: 0.82, note: '40×22', cost: 135, color: '#f0efea' },

  // Rangement & Miroirs
  { kind: 'sdb-colonne-30', label: 'Colonne suspendue', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.30, d: 0.30, h: 1.60, elevation: 0.25, mount: 'wall', note: '30×30', cost: 175, color: '#c59d70' },
  { kind: 'sdb-colonne-35', label: 'Colonne sur pieds', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.35, d: 0.35, h: 1.70, note: '35×35', cost: 215, color: '#c59d70' },
  { kind: 'sdb-demi-col-35', label: 'Demi-colonne 85', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.35, d: 0.32, h: 0.85, note: '35×32', cost: 135, color: '#d6b892' },
  { kind: 'sdb-miroir-60', label: 'Miroir LED 60', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, w: 0.60, d: 0.04, h: 0.70, elevation: 1.20, mount: 'wall', note: '60×70', cost: 95, color: '#d7e3e8' },
  { kind: 'sdb-miroir-80', label: 'Miroir LED 80', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, w: 0.80, d: 0.04, h: 0.70, elevation: 1.20, mount: 'wall', note: '80×70', cost: 125, color: '#d7e3e8' },
  { kind: 'sdb-miroir-120', label: 'Miroir LED 120', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, w: 1.20, d: 0.04, h: 0.70, elevation: 1.20, mount: 'wall', note: '120×70', cost: 175, color: '#d7e3e8' },
  { kind: 'sdb-armoire-miroir-60', label: 'Armoire miroir 60', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.60, d: 0.15, h: 0.70, elevation: 1.20, mount: 'wall', note: '60×70', cost: 155, color: '#cfd9de' },
  { kind: 'sdb-armoire-miroir-80', label: 'Armoire miroir 80', group: 'Bain', sub: 'Rangement & Miroirs', brand: BATH_BRAND, palette: 'bath-furniture', w: 0.80, d: 0.15, h: 0.70, elevation: 1.20, mount: 'wall', note: '80×70', cost: 195, color: '#cfd9de' },

  // WC & Chauffage
  { kind: 'sdb-wc-suspendu', label: 'WC suspendu + bâti', group: 'Bain', sub: 'WC & Chauffage', brand: BATH_BRAND, w: 0.50, d: 0.70, h: 1.15, note: '50×70', cost: 480, color: '#f4f4f1' },
  { kind: 'sdb-wc-compact', label: 'WC compact gain place', group: 'Bain', sub: 'WC & Chauffage', brand: BATH_BRAND, w: 0.36, d: 0.62, h: 0.78, note: '36×62', cost: 185, color: '#f4f4f1' },
  { kind: 'sdb-bidet', label: 'Bidet', group: 'Bain', sub: 'WC & Chauffage', brand: BATH_BRAND, w: 0.36, d: 0.54, h: 0.40, note: '36×54', cost: 195, color: '#f4f4f1' },
  { kind: 'sdb-seche-serv-50', label: 'Sèche-serviettes 50', group: 'Bain', sub: 'WC & Chauffage', brand: BATH_BRAND, palette: 'towel-warmer', w: 0.50, d: 0.10, h: 1.20, elevation: 0.55, mount: 'wall', note: '50×120', cost: 240, color: '#f0f1f0' },
  { kind: 'sdb-seche-serv-55', label: 'Sèche-serviettes 55', group: 'Bain', sub: 'WC & Chauffage', brand: BATH_BRAND, palette: 'towel-warmer', w: 0.55, d: 0.10, h: 1.70, elevation: 0.35, mount: 'wall', note: '55×170', cost: 340, color: '#24272b' },
];
