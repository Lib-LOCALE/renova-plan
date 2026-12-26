/** Nuanciers de finitions et coloris réellement commercialisés en France (IKEA, Leroy Merlin, Castorama, Brico Dépôt, Legrand, Schneider). */
export interface Finish {
  name: string;
  color: string;
}

export const PALETTES = {
  // IKEA tissus & cuirs
  'ikea-kivik': [
    { name: 'Tresund anthracite', color: '#3f4348' },
    { name: 'Tibbleby beige/gris', color: '#c5beb2' },
    { name: 'Gunnared beige', color: '#cfc4b0' },
    { name: 'Kelinge gris-turquoise', color: '#63787d' },
    { name: 'Tallmyra vert foncé', color: '#2e4a3f' },
    { name: 'Grann/Bomstad noir', color: '#222427' },
  ],
  'ikea-soderhamn': [
    { name: 'Fridtuna beige clair', color: '#d5cdc0' },
    { name: 'Viarp beige/brun', color: '#b8aa98' },
    { name: 'Gunnared gris', color: '#7e8287' },
    { name: 'Kelinge bleu foncé', color: '#2b425c' },
    { name: 'Tallmyra vert foncé', color: '#2e4a3f' },
    { name: 'Gris-vert', color: '#7a877d' },
  ],
  'ikea-friheten': [
    { name: 'Skiftebo gris foncé', color: '#4b4f54' },
    { name: 'Hyllie beige', color: '#cbbda9' },
    { name: 'Skiftebo bleu', color: '#3b5570' },
    { name: 'Bomstad noir', color: '#222427' },
  ],
  'ikea-landskrona': [
    { name: 'Gunnared gris foncé', color: '#4e5257' },
    { name: 'Gunnared vert clair', color: '#8fa193' },
    { name: 'Djuparp vert foncé', color: '#2c4a3e' },
    { name: 'Grann/Bomstad brun doré', color: '#8c5630' },
    { name: 'Grann/Bomstad noir', color: '#232528' },
  ],
  'ikea-klippan': [
    { name: 'Vissle gris', color: '#6b7075' },
    { name: 'Kabusa gris foncé', color: '#42464b' },
    { name: 'Bomstad noir', color: '#222427' },
    { name: 'Vissle bleu', color: '#3f5c7a' },
  ],
  'ikea-strandmon': [
    { name: 'Nordvalla gris foncé', color: '#4b4f54' },
    { name: 'Skiftebo jaune', color: '#cfa445' },
    { name: 'Tibbleby beige', color: '#c3b8a6' },
    { name: 'Djuparp vert foncé', color: '#2c4a3e' },
    { name: 'Tommaboda rouille', color: '#9e513a' },
  ],
  'ikea-poang': [
    { name: 'Bouleau / Knisa beige', color: '#d4c7b4' },
    { name: 'Bouleau / Knisa noir', color: '#2c2f33' },
    { name: 'Chêne blanchi / Gunnared beige', color: '#c6b69d' },
    { name: 'Brun-noir / Glose brun', color: '#423026' },
    { name: 'Bouleau / Kelinge jaune', color: '#c99f3c' },
  ],

  // IKEA bois, rangement & déco
  'ikea-wood': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Effet chêne blanchi', color: '#c9b18f' },
    { name: 'Brun-noir', color: '#2b2522' },
    { name: 'Noir', color: '#202327' },
  ],
  'ikea-ash': [
    { name: 'Placage frêne', color: '#d3bc9a' },
    { name: 'Frêne noir', color: '#26282b' },
  ],
  'ikea-walnut': [
    { name: 'Placage noyer', color: '#6c4e37' },
    { name: 'Chêne blanchi', color: '#c9b18f' },
  ],
  'ikea-oak-dark': [
    { name: 'Chêne brun', color: '#6d5239' },
    { name: 'Chêne naturel', color: '#b99364' },
  ],
  'ikea-birch': [
    { name: 'Bouleau massif', color: '#d9be95' },
    { name: 'Blanc', color: '#f2f1ed' },
  ],
  'ikea-indus': [
    { name: 'Noir / Pin teinté', color: '#38322d' },
    { name: 'Noir / Chêne clair', color: '#a88459' },
  ],
  'ikea-besta': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Effet chêne blanchi', color: '#c9b18f' },
    { name: 'Effet noyer', color: '#6b4e37' },
    { name: 'Gris foncé mat', color: '#464a4f' },
    { name: 'Brun-noir', color: '#2b2522' },
    { name: 'Vert grisé', color: '#7a897d' },
  ],
  'ikea-billy': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Effet chêne', color: '#c7ab84' },
    { name: 'Motif noyer', color: '#6c4e37' },
    { name: 'Brun-noir', color: '#2b2522' },
  ],
  'ikea-malm': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Chêne blanchi', color: '#c9b18f' },
    { name: 'Brun-noir', color: '#2b2522' },
    { name: 'Gris foncé', color: '#4d5156' },
  ],
  'ikea-hemnes': [
    { name: 'Teinté blanc', color: '#eceae3' },
    { name: 'Brun-noir', color: '#2c2521' },
    { name: 'Gris foncé', color: '#4e5257' },
    { name: 'Pin naturel', color: '#d7b78a' },
  ],
  'ikea-pax': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Chêne blanchi', color: '#c9b18f' },
    { name: 'Gris foncé', color: '#4a4e54' },
    { name: 'Vert gris', color: '#808f83' },
    { name: 'Beige mat', color: '#cfc3b0' },
  ],
  'ikea-alex': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Chêne blanchi', color: '#c9b18f' },
    { name: 'Gris-turquoise', color: '#537178' },
    { name: 'Noir-brun', color: '#2a2623' },
  ],
  'ikea-mittzon': [
    { name: 'Blanc', color: '#f2f1ed' },
    { name: 'Bouleau', color: '#d8be96' },
    { name: 'Noyer', color: '#6c4e37' },
    { name: 'Noir', color: '#22252a' },
  ],
  'ikea-chair': [
    { name: 'Anthracite', color: '#3b3f44' },
    { name: 'Blanc/beige', color: '#ebe7de' },
    { name: 'Bleu', color: '#3a5572' },
    { name: 'Vert', color: '#4e6b58' },
  ],
  'ikea-tobias': [
    { name: 'Transparent', color: '#d9e4e8' },
    { name: 'Gris fumé', color: '#8b959c' },
    { name: 'Brun-rouge', color: '#9c5649' },
  ],
  'ikea-office-chair': [
    { name: 'Vissle gris foncé', color: '#464a50' },
    { name: 'Glose noir', color: '#222529' },
    { name: 'Gris clair', color: '#dcdfe2' },
  ],
  'ikea-raskog': [
    { name: 'Noir', color: '#222529' },
    { name: 'Blanc', color: '#f1f1ed' },
    { name: 'Gris-vert', color: '#7a8c7e' },
    { name: 'Jaune', color: '#d4a842' },
  ],
  'ikea-lamp': [
    { name: 'Gris foncé', color: '#3d4147' },
    { name: 'Beige', color: '#d4c9b8' },
    { name: 'Laiton', color: '#9c8256' },
    { name: 'Noir mat', color: '#222529' },
    { name: 'Blanc', color: '#f2f1ed' },
  ],
  'ikea-rug': [
    { name: 'Blanc cassé', color: '#e6e1d7' },
    { name: 'Gris moyen', color: '#8c9094' },
    { name: 'Beige', color: '#c7b9a4' },
    { name: 'Vert olive', color: '#778269' },
    { name: 'Bleu foncé', color: '#2f455e' },
  ],

  // Leroy Merlin (Delinia iD, Sensea), Castorama & Brico Dépôt (GoodHome), Legrand & Schneider
  'kitchen-facade': [
    { name: 'Blanc mat', color: '#f2f2ee' },
    { name: 'Blanc brillant', color: '#f7f8f8' },
    { name: 'Lin / Cachemire', color: '#d5c8b6' },
    { name: 'Chêne naturel', color: '#c29b6f' },
    { name: 'Chêne fumé', color: '#6b4e38' },
    { name: 'Vert sauge', color: '#8c9b88' },
    { name: 'Vert forêt', color: '#2e493d' },
    { name: 'Bleu nuit', color: '#283e54' },
    { name: 'Gris anthracite', color: '#3a3e42' },
    { name: 'Noir mat', color: '#222529' },
    { name: 'Terracotta', color: '#b66a50' },
  ],
  'bath-furniture': [
    { name: 'Blanc brillant', color: '#f4f4f1' },
    { name: 'Chêne naturel', color: '#c59d70' },
    { name: 'Chêne clair', color: '#d6b892' },
    { name: 'Gris anthracite', color: '#3d4247' },
    { name: 'Vert sauge', color: '#899985' },
    { name: 'Bleu profond', color: '#2d465c' },
    { name: 'Noir mat', color: '#24272b' },
  ],
  'shower-tray': [
    { name: 'Blanc mat', color: '#f3f3ef' },
    { name: 'Crème / Sable', color: '#dcd2c0' },
    { name: 'Gris béton', color: '#9aa0a4' },
    { name: 'Anthracite ardoise', color: '#3d4247' },
    { name: 'Noir ardoise', color: '#25282c' },
  ],
  'towel-warmer': [
    { name: 'Blanc', color: '#f0f1f0' },
    { name: 'Anthracite', color: '#41464b' },
    { name: 'Noir mat', color: '#24272b' },
    { name: 'Chrome', color: '#b8bec4' },
  ],
  'elec-plate': [
    { name: 'Blanc', color: '#f5f5f2' },
    { name: 'Blanc craie', color: '#ecebe6' },
    { name: 'Aluminium', color: '#a8aeb4' },
    { name: 'Titane', color: '#7c8288' },
    { name: 'Gris galet', color: '#b4b1aa' },
    { name: 'Beige sable', color: '#cfc0a8' },
    { name: 'Anthracite', color: '#3e4349' },
    { name: 'Noir mat / Onyx', color: '#25292e' },
    { name: 'Vert jade', color: '#7c9386' },
    { name: 'Chêne brossé', color: '#b79268' },
  ],
  'hob-glass': [
    { name: 'Verre noir', color: '#1b1e22' },
    { name: 'Verre blanc', color: '#eceeea' },
    { name: 'Anthracite', color: '#3b4046' },
  ],
  'hob-gas': [
    { name: 'Inox', color: '#b9bfc5' },
    { name: 'Verre noir', color: '#1b1e22' },
    { name: 'Verre blanc', color: '#eceeea' },
  ],
  'hood-finish': [
    { name: 'Inox', color: '#b4bac0' },
    { name: 'Noir mat', color: '#24282d' },
    { name: 'Blanc', color: '#f1f2f0' },
    { name: 'Anthracite', color: '#41464c' },
  ],
  'hood-glass': [
    { name: 'Verre noir', color: '#1f2328' },
    { name: 'Verre blanc', color: '#eff0ec' },
    { name: 'Inox', color: '#b4bac0' },
  ],
  appliance: [
    { name: 'Inox', color: '#b8bec4' },
    { name: 'Blanc', color: '#f1f2f0' },
    { name: 'Noir mat', color: '#262a2f' },
    { name: 'Anthracite', color: '#43484e' },
  ],
  'garden-alu': [
    { name: 'Gris anthracite RAL 7016', color: '#363d44' },
    { name: 'Noir sablé', color: '#222529' },
    { name: 'Blanc pur', color: '#f1f2ef' },
    { name: 'Gris galet', color: '#9fa4a8' },
    { name: 'Vert mousse', color: '#3d5442' },
  ],
  'garden-wood': [
    { name: 'Pin autoclave', color: '#b89264' },
    { name: 'Douglas naturel', color: '#c79563' },
    { name: 'Bois exotique', color: '#8e5b38' },
    { name: 'Composite gris', color: '#686d72' },
    { name: 'Bois peint gris', color: '#586169' },
  ],
  'garden-fabric': [
    { name: 'Écru', color: '#ebe5d8' },
    { name: 'Taupe', color: '#9a8f82' },
    { name: 'Anthracite', color: '#3f444a' },
    { name: 'Bleu piscine', color: '#4a7c9b' },
    { name: 'Terracotta', color: '#b86349' },
    { name: 'Vert sauge', color: '#7d917e' },
  ],
  'car-paint': [
    { name: 'Gris métallisé', color: '#7f8790' },
    { name: 'Blanc nacré', color: '#eef0f2' },
    { name: 'Noir', color: '#23262b' },
    { name: 'Bleu nuit', color: '#2d4a6e' },
    { name: 'Rouge carmin', color: '#9e3434' },
    { name: 'Vert olive', color: '#5a6e59' },
  ],
} satisfies Record<string, Finish[]>;

export type PaletteId = keyof typeof PALETTES;
