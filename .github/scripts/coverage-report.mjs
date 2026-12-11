/**
 * Fonctions pures de calcul et de rendu pour la couverture LCOV,
 * le badge SVG autonome et le rapport HTML statique.
 */

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function computeRate(hit, found) {
  if (!found || found <= 0) return 0;
  return (hit / found) * 100;
}

export function formatPercentage(pct) {
  return `${pct.toFixed(1).replace(/\.0$/, "")}%`;
}

export function pickBadgeColor(pct) {
  if (pct >= 90) return "#4c1";
  if (pct >= 80) return "#97ca00";
  if (pct >= 70) return "#a4a61d";
  if (pct >= 60) return "#dfb317";
  if (pct >= 50) return "#fe7d37";
  return "#e05d44";
}

export function parseLcov(lcovText) {
  const files = [];
  let current = null;

  for (const rawLine of String(lcovText).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("SF:")) {
      current = {
        file: line.slice(3).replace(/\\/g, "/"),
        linesFound: 0,
        linesHit: 0,
        functionsFound: 0,
        functionsHit: 0,
        branchesFound: 0,
        branchesHit: 0,
      };
    } else if (line === "end_of_record") {
      if (current) {
        files.push({
          ...current,
          linePct: computeRate(current.linesHit, current.linesFound),
          functionPct: computeRate(current.functionsHit, current.functionsFound),
          branchPct: computeRate(current.branchesHit, current.branchesFound),
        });
        current = null;
      }
    } else if (current) {
      if (line.startsWith("LF:")) current.linesFound = Number(line.slice(3)) || 0;
      else if (line.startsWith("LH:")) current.linesHit = Number(line.slice(3)) || 0;
      else if (line.startsWith("FNF:")) current.functionsFound = Number(line.slice(4)) || 0;
      else if (line.startsWith("FNH:")) current.functionsHit = Number(line.slice(4)) || 0;
      else if (line.startsWith("BRF:")) current.branchesFound = Number(line.slice(4)) || 0;
      else if (line.startsWith("BRH:")) current.branchesHit = Number(line.slice(4)) || 0;
    }
  }

  const totals = files.reduce(
    (acc, item) => ({
      linesFound: acc.linesFound + item.linesFound,
      linesHit: acc.linesHit + item.linesHit,
      functionsFound: acc.functionsFound + item.functionsFound,
      functionsHit: acc.functionsHit + item.functionsHit,
      branchesFound: acc.branchesFound + item.branchesFound,
      branchesHit: acc.branchesHit + item.branchesHit,
    }),
    {
      linesFound: 0,
      linesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
      branchesFound: 0,
      branchesHit: 0,
    }
  );

  return {
    files,
    totals: {
      ...totals,
      linePct: computeRate(totals.linesHit, totals.linesFound),
      functionPct: computeRate(totals.functionsHit, totals.functionsFound),
      branchPct: computeRate(totals.branchesHit, totals.branchesFound),
    },
  };
}

export function renderCoverageBadgeSvg(pct, label = "coverage") {
  const valueText = formatPercentage(pct);
  const color = pickBadgeColor(pct);
  const labelWidth = Math.max(58, label.length * 7 + 12);
  const valueWidth = Math.max(42, valueText.length * 7 + 14);
  const totalWidth = labelWidth + valueWidth;

  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(valueText);
  const labelTextWidth = (labelWidth - 10) * 10;
  const valueTextWidth = (valueWidth - 10) * 10;
  const labelX = Math.round((labelWidth / 2) * 10);
  const valueX = Math.round((labelWidth + valueWidth / 2) * 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="20" fill="#555"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${labelX}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)" textLength="${labelTextWidth}">${safeLabel}</text>
    <text x="${labelX}" y="140" transform="scale(.1)" fill="#fff" textLength="${labelTextWidth}">${safeLabel}</text>
    <text aria-hidden="true" x="${valueX}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)" textLength="${valueTextWidth}">${safeValue}</text>
    <text x="${valueX}" y="140" transform="scale(.1)" fill="#fff" textLength="${valueTextWidth}">${safeValue}</text>
  </g>
</svg>
`;
}

export function renderCoverageHtml(summary, metadata = {}) {
  const { files, totals } = summary;
  const generatedAt = escapeXml(metadata.generatedAt || new Date().toISOString());
  const commitSha = metadata.commitSha ? escapeXml(metadata.commitSha.slice(0, 7)) : null;

  const rowsHtml = files
    .map(
      (f) => `<tr>
          <td><code>${escapeXml(f.file)}</code></td>
          <td>${f.linesHit} / ${f.linesFound} (${formatPercentage(f.linePct)})</td>
          <td>${f.functionsHit} / ${f.functionsFound} (${formatPercentage(f.functionPct)})</td>
          <td>${f.branchesHit} / ${f.branchesFound} (${formatPercentage(f.branchPct)})</td>
        </tr>`
    )
    .join("\n        ");

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Couverture des tests — CubeSat 3U</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 2rem; background: #f4f6f9; color: #1e293b; }
      main { max-width: 860px; margin: 0 auto; background: #fff; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
      h1 { margin-top: 0; }
      .meta { color: #475569; font-size: 0.95rem; margin-bottom: 1rem; }
      .badge { margin: 0.75rem 0 1.25rem; }
      table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
      th, td { border-bottom: 1px solid #e2e8f0; padding: 0.6rem; text-align: left; }
      tfoot td { font-weight: 600; background: #f8fafc; }
      a { color: #0f4c81; }
    </style>
  </head>
  <body>
    <main>
      <h1>Rapport de couverture des tests</h1>
      <p class="meta">
        Généré le ${generatedAt}${commitSha ? ` · Commit <code>${commitSha}</code>` : ""}
      </p>
      <div class="badge">
        <img src="../badges/coverage.svg" alt="Couverture des tests : ${escapeXml(formatPercentage(totals.linePct))}" />
      </div>
      <table>
        <thead>
          <tr>
            <th>Fichier</th>
            <th>Lignes</th>
            <th>Fonctions</th>
            <th>Branches</th>
          </tr>
        </thead>
        <tbody>
        ${rowsHtml || '<tr><td colspan="4">Aucun fichier couvert</td></tr>'}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td>${totals.linesHit} / ${totals.linesFound} (${formatPercentage(totals.linePct)})</td>
            <td>${totals.functionsHit} / ${totals.functionsFound} (${formatPercentage(totals.functionPct)})</td>
            <td>${totals.branchesHit} / ${totals.branchesFound} (${formatPercentage(totals.branchPct)})</td>
          </tr>
        </tfoot>
      </table>
      <p><a href="../">← Retour à la station sol CubeSat 3U</a></p>
    </main>
  </body>
</html>
`;
}
