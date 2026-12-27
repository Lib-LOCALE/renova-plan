# Code signing policy / Politique de signature

Free code signing provided by [SignPath.io](https://signpath.io), certificate by
[SignPath Foundation](https://signpath.org).

> **Status / État:** RenovaPlan is applying to the SignPath Foundation program. Current installers are **not signed yet**.
> RenovaPlan prépare sa demande auprès de SignPath Foundation. Les installeurs actuels **ne sont pas encore signés**.

## What is signed / Ce qui est signé

The Windows installer (`RenovaPlan_*_x64-setup.exe`) built for each public release of
[RenovaPlan](https://github.com/Lib-LOCALE/renova-plan). It is compiled exclusively on GitHub-hosted runners from this
repository via GitHub Actions (`.github/workflows/release.yml`) and signed only after a maintainer approves the signing
request.

L'installeur Windows (`RenovaPlan_*_x64-setup.exe`) produit pour chaque version publique de RenovaPlan, compilé
exclusivement sur les machines hébergées par GitHub via GitHub Actions (`.github/workflows/release.yml`) et signé
uniquement après approbation de la demande par le mainteneur.

## Team roles / Rôles

- **Committers and reviewers / Auteurs et relecteurs** : [Lib-LOCALE](https://github.com/Lib-LOCALE)
- **Approvers / Approbateurs** : [Lib-LOCALE](https://github.com/Lib-LOCALE)

## Privacy policy / Vie privée

This program will not transfer any information to other networked systems unless specifically requested by the user or
the person installing or operating it, except for the update check described below.

- **Updates**: at launch and every 6 hours while it is open, the app reads `latest.json` from GitHub Releases. If a newer
  version exists, it downloads it and verifies its signature. No project data is sent.
- **Land parcel lookup (optional)**: only when you ask for it, the address you typed is sent to the French mapping
  agency's public services (`data.geopf.fr`, `apicarto.ign.fr`).

No account, no analytics. Your `.renova` project files stay on your local disk.

Ce logiciel ne transmet aucune information sur le réseau, sauf à la demande explicite de l'utilisateur et à l'exception
de la recherche de mise à jour décrite ici.

- **Mises à jour** : au lancement puis toutes les 6 heures tant qu'elle est ouverte, l'application lit `latest.json` sur
  GitHub Releases. Si une version plus récente existe, elle la télécharge et contrôle sa signature. Aucune donnée de
  projet n'est envoyée.
- **Recherche de parcelle (facultative)** : seulement si vous la demandez, l'adresse saisie est envoyée aux services
  publics de l'IGN (`data.geopf.fr`, `apicarto.ign.fr`).

Aucun compte, aucune télémétrie. Vos projets `.renova` restent sur votre disque local.
