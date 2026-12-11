---
name: coverage-badge-github-pages
description: >-
  Reusable guide to measure test coverage in GitHub Actions, generate a
  self-hosted SVG badge and HTML report without third-party services, publish
  them via GitHub Pages, and embed the badge in README.md.
---

# Badge de Couverture Autonome (GitHub Actions + GitHub Pages)

Procédure réutilisable pour afficher un badge de couverture des tests dans `README.md` sans service tiers (ni Codecov/Coveralls/shields.io) et sans polluer l'historique Git de `main`.

## Principes

1. **Zéro service tiers** : la couverture est mesurée et rendue en SVG localement dans le runner CI.
2. **Historique `main` propre** : aucun commit automatique de badge sur `main`. Le badge et le rapport sont publiés via GitHub Pages (`_site/` via `actions/deploy-pages`, ou branche `gh-pages` avec `?raw=true` pour un dépôt privé).
3. **Badge cliquable** : le badge pointe vers un rapport HTML statique publié au même endroit.

## Étapes d'intégration dans un projet

### 1. Produire un fichier LCOV en CI
Configurer la commande de couverture dans `package.json` (ou l'outil du langage) pour générer `coverage/lcov.info` :
- Exemple Node.js 22+ natif (sans dépendance) :
  ```json
  "test:coverage": "node --test --experimental-test-coverage --test-coverage-include=\"src/**/*.js\" --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/unit/*.test.js"
  ```
- Ajouter `coverage`, `_site` et `*.lcov` dans `.gitignore`.

### 2. Générer le badge SVG et le rapport HTML
Utiliser un script autonome (ex. `.github/scripts/coverage-report.mjs` + `.github/scripts/generate-coverage-badge.mjs`) qui :
- Parse `coverage/lcov.info` (`SF`, `LF`, `LH`, `FNF`, `FNH`, `BRF`, `BRH`).
- Calcule le pourcentage global de lignes couvertes et choisit la couleur par palier (`>=90` `#4c1`, `>=80` `#97ca00`, `>=70` `#a4a61d`, `>=60` `#dfb317`, `>=50` `#fe7d37`, `<50` `#e05d44`).
- Écrit `badges/coverage.svg` (SVG autonome, sans ressources externes) et `coverage/index.html`.

### 3. Publier dans le workflow GitHub Actions
- Dans le job de test (`test-and-verify`) :
  1. Exécuter `mkdir -p coverage && npm run test:coverage`.
  2. Exécuter le script générateur vers `coverage/site`.
  3. Publier `coverage/site/` via `actions/upload-artifact`.
- Dans le job de déploiement (`deploy-pages`, `needs: test-and-verify`) :
  1. Copier les fichiers statiques du site dans `_site/`.
  2. Télécharger l'artefact `coverage-site` dans `_site` (produisant `_site/badges/coverage.svg` et `_site/coverage/index.html`).
  3. Déployer `_site` avec `actions/upload-pages-artifact` + `actions/deploy-pages`.

### 4. Afficher le badge dans `README.md`
- **Dépôt et Pages publics** :
  ```markdown
  [![Couverture des tests](https://<owner>.github.io/<repo>/badges/coverage.svg)](https://<owner>.github.io/<repo>/coverage/)
  ```
- **Dépôt privé (publié sur branche `gh-pages`)** :
  ```markdown
  [![Couverture des tests](https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<owner>.github.io/<repo>/coverage/)
  ```

## Vérification
- Vérifier que le script générateur produit un SVG et un HTML valides à partir d'un fichier LCOV.
- Vérifier que `npm run test:coverage` fonctionne avec `package-lock.json` existant sans ajout de dépendance non verrouillée.
- Vérifier après push que le job `deploy-pages` publie bien `/badges/coverage.svg` et `/coverage/`.
