---
name: RenovaPlan
description: Maquette d’architecte pour dessiner, visualiser et chiffrer une rénovation
colors:
  on: "#1e3556"
  ground: "#f0e8da"
  panel: "#fffdf9"
  ink: "#2b2620"
  soft: "#6b6155"
  rule: "#e8dfd0"
  accent: "#1d5fd8"
  mark: "#c2410c"
  status-new: "#157a55"
  status-demolish: "#c4322b"
  glass: "#1a7a98"
typography:
  family: "Hanken Grotesk Variable"
  body: "15px/1.4, 400"
  panel-title: "14px, 700"
  label: "12px, 400"
rounded:
  control: "10px"
  isle: "14px"
  drawer: "20px"
spacing:
  tight: "4px"
  control: "8px"
  panel: "12px"
  section: "16px"
---

# RenovaPlan : système visuel

## Idée

La maquette d'abord. Le plan ou la 3D occupe toute la fenêtre, posé sur un fond plâtre chaud. Les commandes flottent autour, dans quelques îlots. La couleur vive appartient aux pièces du logement et aux objets.

## Structure

- Haut gauche : projet, version, annuler, rétablir. Haut centre : 3D, Plan, Les deux. Haut droite : surface (ouvre Pièces), montant (ouvre Budget), enregistrer, menu, puis les phases.
- Bas gauche : niveaux. Bas droite : cadrage, soleil, œil (ce qui est affiché), se promener.
- Tiroir du bas : sept familles, des onglets, puis des vignettes à glisser. Recliquer la famille ouverte replie le tiroir.
- Vues et photos : le bouton appareil photo remplace le tiroir du bas par la pellicule. Vues gardées à gauche, photos de chantier par date à droite. Une photo épinglée est une pastille ronde sur le plan et la 3D, visible tant que la pellicule est ouverte.
- Comparer : quatrième bouton des phases. Un trait blanc à poignée bleu de travail sépare Avant et Après sur toute la 3D.
- Soleil : le bouton ouvre le cadran autour de la parcelle, le pilote (moment, heure, saison) et le panneau « Terrain et soleil ». Le tiroir se replie, puis revient à la fermeture. Le doré (`--sun`, `--sun-arc`) est réservé au soleil.
- Barre bleu marine à flèche au-dessus de l'objet sélectionné, icônes seules avec info-bulle.
- Panneau droit flottant de 340 px, fermé par défaut.
- Nouveautés : une fenêtre de 700 px, une nouveauté à la fois (schéma, texte, où la trouver), montrée une fois après une mise à jour puis depuis le menu. Contenu dans `src/lib/state/news.ts`, à compléter à chaque version qui change quelque chose pour l'utilisateur.
- `app.insets()` donne la place prise par les panneaux : le plan et la 3D se centrent dans le reste.
- Tout panneau flottant porte `data-ui`, sinon l'éditeur pose des objets au travers.

## Couleur

- Bleu de travail (`--on`) pour ce qui est actif, cobalt (`--accent`) pour la sélection dans le plan.
- Vert pour ce qui est créé, rouge hachuré pour ce qui est démoli, orange pour une cote à vérifier.
- Les trois thèmes Clair, Sombre et Dracula redéfinissent les mêmes variables dans `src/app.css`.

## Icônes

- Hugeicons gratuit au trait 1,7 px, dans `src/lib/ui/icons.ts`. Lucide au même trait pour le reste.

## Plan et 3D

- Le plan est du SVG en coordonnées réelles. Les textes gardent une taille constante grâce à `--k`.
- Les états sont doublés par un motif ou un trait, jamais par la seule couleur.
- En 3D, les murs sont coupés bas par défaut et leur section reste foncée, comme sur une maquette.

## Règles

- Faire : réutiliser les variables, garder les chiffres alignés, nommer les actions par leur effet.
- Ne pas faire : colorer les contrôles inactifs, ajouter des cartes hors nuancier, coder une couleur d'interface en dur.

<!-- basilou-studio:debut -->
## Règles visuelles validées (Basilou Studio)

- **[layout]** Planches à l'échelle : habillage « bandeau d'atelier » (cartouche en bandeau, bleu de travail), rendu couleur, lavis ou trait au choix.
- **[layout]** Vues gardées et photos de chantier dans une pellicule en bas, à la place du tiroir ; « Comparer » tire un rideau Avant/Après sur toute la 3D. *(Pourquoi : Piste A « La pellicule » validée au Studio le 2026-12-30)*
- **[layout]** Électricité et plomberie dans un panneau « Réseaux » à droite (comme Pièces et Budget), onglets Électricité / Eau, liste par pièce avec bouton « Poser », tableau électrique en bas et tracés sur le plan. — Pourquoi : Piste A « Le panneau » validée au Studio le 2026-12-30
<!-- basilou-studio:fin -->
