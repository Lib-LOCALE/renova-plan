export interface News {
  version: string;
  art: 'sun' | 'dims' | 'screen';
  title: string;
  text: string;
  where: string;
}

/** Nouveautés présentées, de la plus récente à la plus ancienne. Seulement ce qui change pour l'utilisateur. */
export const NEWS: News[] = [
  { version: '26.12.26', art: 'dims', title: 'Électricité vérifiée et tracé de l’eau', text: 'Le panneau Réseaux liste ce qui manque pièce par pièce selon la NF C 15-100, signale les prises trop près de l’eau, dessine le tableau électrique et trace eau froide, chaude et évacuations le long des murs.', where: 'Bouton éclair, en haut à droite' },
  { version: '26.12.25', art: 'dims', title: 'Sur Mac, et en pieds et pouces', text: 'RenovaPlan s’installe aussi sur Mac. Les cotes se lisent et se tapent en pieds et pouces : écrivez 10\' 6 et le mur prend sa longueur.', where: 'Menu, puis Réglages' },
  { version: '26.12.24', art: 'sun', title: 'Le soir, vos lampes éclairent', text: 'Passez à la nuit : chaque lampe posée éclaire sa pièce. Gardez vos angles, tirez le rideau Avant / Après et épinglez vos photos de chantier là où elles ont été prises.', where: 'Bouton appareil photo, en bas à droite' },
  { version: '26.12.23', art: 'screen', title: 'Vos fichiers entrent et sortent', text: 'Reprenez un projet Sweet Home 3D avec ses murs et ses meubles, calez un plan PDF à son échelle ou posez un objet 3D. Repartez avec un DXF pour l’architecte ou la maison en GLB.', where: 'Menu, puis Importer un fichier' },
  { version: '26.12.22', art: 'dims', title: 'Des plans à l’échelle pour vos artisans', text: 'Sortez les murs de la cuisine ou du bain vus de face, les façades et deux coupes, cotés et à l’échelle sur A4 ou A3. Couleur, lavis ou trait, puis un PDF net à imprimer.', where: 'Menu, puis Plans à l’échelle' },
  { version: '26.12.21', art: 'screen', title: 'Des toits et des combles', text: 'Posez un toit 2 pans, 4 pans ou monopente et ses fenêtres. Baissez son pied : les rampants coupent les murs et le Carrez suit. Chaque escalier perce le plancher du dessus, avec son garde-corps.', where: 'Tiroir Pièces, onglets Toits et Structure' },
  { version: '26.12.20', art: 'screen', title: 'Chaque mur a sa finition', text: 'Peignez ou carrelez un mur, une crédence ou toute une pièce. Tournez les lames du parquet et posez vos propres motifs à partir d’une photo. Le budget suit.', where: 'Tiroir Couleurs, onglet Murs' },
  { version: '26.12.19', art: 'screen', title: 'Le budget suit la rénovation', text: 'Cochez ce qui est à refaire dans une pièce : sol, murs ou plafond. Changez chaque prix, puis transformez une ligne en devis. La TVA est détaillée.', where: 'Bouton du montant, en haut à droite' },
  { version: '26.12.15', art: 'sun', title: 'Le soleil sur votre terrain', text: 'Faites glisser le soleil autour de la maison : les ombres suivent l’heure et la saison. Chaque arbre indique sa distance aux voisins.', where: 'Bouton soleil, en bas à droite' },
  { version: '26.12.14', art: 'dims', title: 'Les murs donnent leurs cotes', text: 'Les longueurs des façades et des cloisons s’écrivent toutes seules sur le plan. Une cote posée à la main garde la priorité.', where: 'Bouton œil, puis Cotes' },
  { version: '26.12.13', art: 'screen', title: 'La maquette d’abord', text: 'Le plan et la 3D occupent toute la fenêtre. Pièces, meubles et jardin se glissent depuis le tiroir du bas.', where: 'Tiroir du bas' },
];

const parts = (v: string) => v.split('.').map(Number);
export function isNewer(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

/** `seen` : dernière version vue. Sans elle, un habitué découvre tout et un nouveau venu n'est pas dérangé. */
export function unseenNews(seen: string | null, regular: boolean, list = NEWS): News[] {
  if (seen) return list.filter((n) => isNewer(n.version, seen));
  return regular ? list : [];
}
