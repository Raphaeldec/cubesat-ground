import fs from "node:fs";
import path from "node:path";
import {
  formatPercentage,
  parseLcov,
  renderCoverageBadgeSvg,
  renderCoverageHtml,
} from "./coverage-report.mjs";

const lcovPath = process.argv[2] || "coverage/lcov.info";
const outputRoot = process.argv[3] || "coverage/site";

if (!fs.existsSync(lcovPath)) {
  console.error(`Fichier LCOV introuvable : ${lcovPath}`);
  process.exit(1);
}

const lcovContent = fs.readFileSync(lcovPath, "utf8");
const summary = parseLcov(lcovContent);

const badgesDir = path.join(outputRoot, "badges");
const reportDir = path.join(outputRoot, "coverage");
fs.mkdirSync(badgesDir, { recursive: true });
fs.mkdirSync(reportDir, { recursive: true });

const svg = renderCoverageBadgeSvg(summary.totals.linePct);
const html = renderCoverageHtml(summary, {
  commitSha: process.env.GITHUB_SHA,
});

fs.writeFileSync(path.join(badgesDir, "coverage.svg"), svg, "utf8");
fs.writeFileSync(path.join(reportDir, "index.html"), html, "utf8");

const pctText = formatPercentage(summary.totals.linePct);
console.log(
  `Badge de couverture généré : ${pctText} (${summary.totals.linesHit}/${summary.totals.linesFound} lignes)`
);

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Couverture des tests unitaires\n- **Lignes** : ${pctText} (${summary.totals.linesHit}/${summary.totals.linesFound})\n- **Fonctions** : ${formatPercentage(summary.totals.functionPct)} (${summary.totals.functionsHit}/${summary.totals.functionsFound})\n`,
    "utf8"
  );
}
