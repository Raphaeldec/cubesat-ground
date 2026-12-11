---
name: atdd-workflow
description: >-
  Guide step-by-step Acceptance Test-Driven Development (ATDD) for this CubeSat
  ground station project using Playwright E2E acceptance tests and Node.js
  unit tests. Use this skill whenever implementing a new feature, user story,
  telemetry format change, or bug fix.
---

# Workflow ATDD — Station Sol CubeSat 3U

Appliquer systématiquement ce cycle pour toute évolution fonctionnelle ou correction.

## Étapes

### 1. Formuler les critères d'acceptation
Traduire la demande en scénarios concrets **Étant donné / Quand / Alors** :
- Comportement UI attendu dans `src/index.html` / `src/app.js` (saisie, retour `#feedback`, mise à jour du DOM `#telemetry-rows` ou `#pass-status`).
- Règles métier associées dans `src/telemetry.js` (validation de trame, seuils d'alerte, format v1/v2, fenêtre de passage).
- Cas nominaux **et** cas d'erreur / limites.

### 2. Écrire le test d'acceptation (Phase Rouge)
1. Ajouter ou compléter un scénario dans `tests/e2e/station.spec.js` (ou un nouveau fichier `tests/e2e/*.spec.js`) avec `@playwright/test`.
2. Si la règle touche le parsing ou un calcul métier pur, ajouter également les cas unitaires dans `tests/unit/telemetry.test.js` avec `node:test` et `node:assert/strict`.
3. Exécuter les tests pour confirmer l'échec attendu avant toute modification de `src/` :
   ```bash
   npm run test:unit
   npm run test:e2e
   ```

### 3. Implémenter le code minimal (Phase Verte)
1. Mettre à jour la logique métier pure dans `src/telemetry.js` sans importer ni manipuler le DOM.
2. Mettre à jour l'interface et le câblage dans `src/index.html`, `src/styles.css` et `src/app.js` en conservant des chemins relatifs compatibles avec un hébergement statique.
3. Ré-exécuter la suite complète :
   ```bash
   npm test
   ```

### 4. Refactoriser et valider
1. Factoriser les duplications éventuelles dans `src/` et `tests/` sans altérer le comportement validé.
2. Vérifier une dernière fois que `npm test` passe intégralement sans test ignoré ni régression.
