# Code signing policy / Politique de signature

> **Status / État:** Windows installers (`RenovaPlan_*_x64-setup.exe`) are **not Authenticode-signed** at this time.
> The macOS app (`RenovaPlan_*_universal.dmg`) carries an ad-hoc signature only and is **not notarized by Apple**.
> In-app updates distributed through GitHub Releases (`latest.json`) are signed with the project's Tauri updater key.
>
> Les installeurs Windows (`RenovaPlan_*_x64-setup.exe`) ne portent **pas de signature Windows** pour le moment.
> L'application Mac (`RenovaPlan_*_universal.dmg`) n'a qu'une signature locale et n'est **pas validée par Apple**. Les
> mises à jour intégrées publiées sur GitHub Releases (`latest.json`) sont signées avec la clé de mise à jour Tauri du
> projet.

## Release provenance / Fabrication des versions

Public installers (`RenovaPlan_*_x64-setup.exe`, `.dmg`, `.deb` and `.AppImage`) for
[RenovaPlan](https://github.com/Lib-LOCALE/renova-plan) are built exclusively on GitHub-hosted runners from this
repository via GitHub Actions (`.github/workflows/release.yml`).

Les installeurs publics (`RenovaPlan_*_x64-setup.exe`, `.dmg`, `.deb` et `.AppImage`) de RenovaPlan sont compilés
exclusivement sur les machines hébergées par GitHub depuis ce dépôt via GitHub Actions
(`.github/workflows/release.yml`).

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
