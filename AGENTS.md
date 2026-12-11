# AGENTS.md — Station Sol CubeSat 3U (MVP)

Ce document définit le cadre de travail, l'architecture et les conventions de développement assisté par agent pour le dépôt `cubesat-ground`.

## Contexte et architecture du projet

Application web statique sans étape de build (Vanilla JS, ES Modules `"type": "module"`, HTML5/CSS3) simulant la réception, le décodage et l'archivage de télémétrie d'une station sol CubeSat 3U.

- `src/index.html` : interface opérateur de la station sol (langue `fr`).
- `src/styles.css` : feuille de styles.
- `src/telemetry.js` : logique métier pure et sans dépendance DOM (`parseTelemetryFrame` pour les trames `v1`/`v2`, `evaluatePassWindow` pour l'élévation antenne).
- `src/app.js` : câblage DOM (`initApp`) et gestion du journal de télémétrie en mémoire.
- `tests/unit/*.test.js` : tests unitaires exécutés avec le runner natif Node.js (`node --test` + `node:assert/strict`).
- `tests/e2e/*.spec.js` : tests fonctionnels et d'acceptation exécutés avec Playwright (`@playwright/test`, Chromium headless) contre `http-server src -p 4173 -c-1`.
- `.github/workflows/ci-cd.yml` : pipeline GitHub Actions (`test-and-verify` puis `deploy-pages` sur `main`).

## Contraintes techniques

1. **Node.js >= 22** (CI exécutée sur Node 24) et **ES Modules** natifs dans `src/` et `tests/`.
2. **Aucun bundler ni transpilation** : le job `deploy-pages` publie directement le dossier `src/` sur GitHub Pages. Tous les chemins dans `src/` doivent rester relatifs (`./styles.css`, `./app.js`, `./telemetry.js`) et autonomes.
3. **Séparation Domaine / DOM** : toute règle métier (parsing, validation, seuils d'alerte, calculs de passage) doit vivre dans des fonctions pures exportées (ex. `src/telemetry.js`), testables unitairement sans navigateur.
4. **Langue et conventions** : interface utilisateur, messages d'erreur, descriptions de tests et commentaires non évidents rédigés de manière cohérente avec le dépôt (français).

## Méthodologie de développement : ATDD (Acceptance Test-Driven Development)

Toute nouvelle fonctionnalité, évolution de format de trame ou correction de bug doit suivre le cycle ATDD :

1. **Spécifier les critères d'acceptation** (scénarios *Étant donné / Quand / Alors*) avant d'écrire le code applicatif.
2. **Écrire d'abord le test d'acceptation** dans `tests/e2e/*.spec.js` (et les tests unitaires associés dans `tests/unit/*.test.js` si la logique métier `src/telemetry.js` est concernée).
3. **Phase Rouge** : exécuter les tests (`npm run test:e2e` / `npm run test:unit`) et vérifier qu'ils échouent pour la bonne raison (comportement attendu manquant).
4. **Phase Verte** : implémenter le code minimal dans `src/` pour faire passer les tests.
5. **Refactorisation** : nettoyer et factoriser le code si nécessaire tout en maintenant tous les tests au vert.

## Commandes de vérification

- `npm start` : démarre le serveur statique local sur `http://127.0.0.1:4173`.
- `npm run test:unit` : lance les tests unitaires (`node --test tests/unit/*.test.js`).
- `npm run test:e2e` : lance les tests Playwright (`playwright test`).
- `npm test` : enchaîne `test:unit` puis `test:e2e` (à exécuter avant de considérer une tâche terminée).

## Skills disponibles dans le dépôt

Les compétences spécialisées du projet se trouvent dans `.agents/skills/` :
- `atdd-workflow` : déroulé détaillé du cycle ATDD adapté à Playwright et `node --test`.
- `testing-and-playwright` : conventions d'écriture, d'exécution et de débogage des tests unitaires et E2E.
- `ci-cd-github-pages` : règles de compatibilité avec `.github/workflows/ci-cd.yml` et le déploiement GitHub Pages de `src/`.
