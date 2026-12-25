# Code signing policy / Politique de signature

Free code signing provided by [SignPath.io](https://signpath.io), certificate by
[SignPath Foundation](https://signpath.org).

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
the person installing or operating it, except for a single update check against GitHub Releases (`latest.json`) at
launch. No account, no analytics, and no personal data are collected or sent. Your `.renova` project files stay strictly
on your local disk.

Ce logiciel ne transmet aucune information sur le réseau, sauf à la demande explicite de l'utilisateur et à l'exception
d'une unique vérification de mise à jour signée sur GitHub Releases (`latest.json`) au démarrage. Aucun compte, aucune
télémétrie et aucune donnée personnelle ne sont collectés. Vos projets `.renova` restent strictement sur votre disque
local.
