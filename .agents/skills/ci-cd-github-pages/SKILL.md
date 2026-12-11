---
name: ci-cd-github-pages
description: >-
  Rules and verification checklist for the GitHub Actions CI/CD workflow
  (.github/workflows/ci-cd.yml) and GitHub Pages deployment from src/. Use this
  skill when editing workflow files, package.json scripts, playwright.config.js,
  or static resource references in src/.
---

# Pipeline CI/CD et Déploiement GitHub Pages

## Structure du workflow (`.github/workflows/ci-cd.yml`)

Le workflow s'exécute sur `push` et `pull_request` vers `main` (et via `workflow_dispatch`) avec deux jobs séquentiels :

1. **`test-and-verify`** :
   - Node.js `24` (`actions/setup-node@v7`, cache `npm`).
   - `npm ci` (nécessite que `package.json` et `package-lock.json` soient synchronisés).
   - `npm run test:coverage` puis génération locale de `badges/coverage.svg` et `coverage/index.html` via `.github/scripts/generate-coverage-badge.mjs`.
   - `npx playwright install --with-deps --only-shell chromium`.
   - `npm run test:e2e` (publie l'artefact `playwright-report/` en cas d'échec).
   - Publie l'artefact `coverage-site`.
2. **`deploy-pages`** (`needs: test-and-verify`, uniquement après réussite) :
   - Assemble `_site/` à partir de `src/` et de l'artefact `coverage-site` (`badges/coverage.svg`, `coverage/index.html`).
   - Empaquette `_site` (`actions/upload-pages-artifact@v5` avec `path: "_site"`).
   - Déploie sur l'environnement `github-pages`.

## Règles de compatibilité obligatoires

1. **Autonomie de `src/`** : aucun fichier situé en dehors de `src/` (y compris `node_modules/`) n'est déployé sur GitHub Pages. Toute ressource référencée par `src/index.html`, `src/app.js` ou `src/styles.css` doit résider dans `src/` et utiliser des chemins relatifs (`./...`).
2. **Pas d'étape de build** : `src/` doit fonctionner tel quel en ES Modules natifs dans un navigateur moderne.
3. **Cohérence `package-lock.json`** : si une dépendance est ajoutée ou modifiée dans `package.json`, mettre à jour `package-lock.json` pour que `npm ci` réussisse en CI.
4. **Parité locale avant commit/push** : exécuter `npm test` localement pour reproduire les vérifications du job `test-and-verify`.
