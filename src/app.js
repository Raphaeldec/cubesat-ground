import {
  parseTelemetryFrame,
  evaluatePassWindow,
  summarizeTelemetryHistory,
  filterTelemetryHistory,
} from "./telemetry.js";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function initApp(doc = document) {
  const history = [];
  const form = doc.getElementById("telemetry-form");
  const input = doc.getElementById("telemetry-input");
  const elevationInput = doc.getElementById("elevation-input");
  const passStatus = doc.getElementById("pass-status");
  const feedback = doc.getElementById("feedback");
  const totalCount = doc.getElementById("total-count");
  const alertCount = doc.getElementById("alert-count");
  const alertOnlyFilter = doc.getElementById("alert-only-filter");
  const tbody = doc.getElementById("telemetry-rows");

  if (!form || !input || !tbody) return;

  const updatePass = () => {
    const elev = Number(elevationInput?.value ?? 0);
    try {
      const res = evaluatePassWindow(elev);
      passStatus.textContent = res.visible
        ? `Passage actif (${res.elevationDeg}° ≥ ${res.minElevationDeg}°)`
        : `Hors fenêtre (${res.elevationDeg}° < ${res.minElevationDeg}°)`;
      passStatus.dataset.visible = String(res.visible);
    } catch (err) {
      passStatus.textContent = err.message;
    }
  };

  const renderJournal = () => {
    const { total, alerts } = summarizeTelemetryHistory(history);
    if (totalCount) totalCount.textContent = String(total);
    if (alertCount) alertCount.textContent = String(alerts);

    const visibleRows = filterTelemetryHistory(
      history,
      Boolean(alertOnlyFilter?.checked)
    );

    tbody.innerHTML = visibleRows
      .map(
        (item) => `
        <tr>
          <td>${escapeHtml(item.satId)}</td>
          <td>${escapeHtml(item.version)}</td>
          <td>${Number.isNaN(item.battery) ? "N/A" : `${item.battery}%`}</td>
          <td>${Number.isNaN(item.temp) ? "N/A" : `${item.temp}°C`}</td>
          <td>${escapeHtml(item.mode)}</td>
          <td>${item.alert ? "ALERTE" : "OK"}</td>
        </tr>`
      )
      .join("");
  };

  elevationInput?.addEventListener("input", updatePass);
  alertOnlyFilter?.addEventListener("change", renderJournal);
  updatePass();
  renderJournal();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const parsed = parseTelemetryFrame(input.value);

    if (!parsed.valid) {
      feedback.textContent = `Erreur : ${parsed.error}`;
      feedback.className = "feedback error";
      return;
    }

    history.unshift(parsed);
    feedback.textContent = parsed.alert
      ? `Alerte détectée sur ${parsed.satId} (${parsed.version})`
      : `Trame ${parsed.version} archivée pour ${parsed.satId}`;
    feedback.className = parsed.alert ? "feedback alert" : "feedback ok";

    renderJournal();
    input.value = "";
  });
}

if (typeof document !== "undefined") {
  initApp(document);
}
