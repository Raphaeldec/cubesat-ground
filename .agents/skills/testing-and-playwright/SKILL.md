---
name: testing-and-playwright
description: >-
  Conventions and commands for running, writing, and debugging native Node.js
  unit tests (node --test) and Playwright E2E acceptance tests in this
  repository. Use this skill when writing tests, running verification suites,
  or troubleshooting test failures.
---

# Tests Unitaires et Playwright (E2E)

## Commandes du projet

| Commande | Portée | Outil |
| :--- | :--- | :--- |
| `npm run test:unit` | `tests/unit/*.test.js` | `node --test` |
| `npm run test:e2e` | `tests/e2e/*.spec.js` | `@playwright/test` |
| `npm test` | Unitaires puis E2E | `node --test` + Playwright |

## Tests unitaires (`tests/unit/*.test.js`)

- Importer `test` depuis `"node:test"` et `assert` depuis `"node:assert/strict"`.
- Tester uniquement les modules purs (ex. `../../src/telemetry.js`) avec des entrées nominales, invalides et aux bornes (ex. `BAT < 20`, `TEMP > 45`, élévation égale au seuil).
- Ne pas laisser de tests commentés oubliés sauf s'ils correspondent à une anomalie explicitement documentée en cours de traitement.

## Tests E2E / d'acceptation (`tests/e2e/*.spec.js`)

- Configuration définie dans `playwright.config.js` :
  - `baseURL`: `http://127.0.0.1:4173`
  - `webServer`: lance `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`).
  - `headless: true`, timeout `30_000` ms.
- Privilégier les sélecteurs accessibles ou les identifiants stables déjà présents dans `src/index.html` (`getByRole`, `#elevation-input`, `#pass-status`, `#telemetry-input`, `#feedback`, `#telemetry-rows`).
- Utiliser les assertions web-first de Playwright (`await expect(...).toBeVisible()`, `toContainText()`, `toHaveCount()`) et éviter les `waitForTimeout` arbitraires.

## Dépannage local

- Si Playwright signale un binaire Chromium manquant, installer le shell headless comme en CI :
  ```bash
  npx playwright install --with-deps --only-shell chromium
  ```
- Si le port `4173` est déjà occupé par une ancienne instance de `http-server`, vérifier ou arrêter le serveur local avant de relancer `npm run test:e2e`.
