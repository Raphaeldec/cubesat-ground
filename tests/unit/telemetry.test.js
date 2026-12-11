import test from "node:test";
import assert from "node:assert/strict";
import {
  parseTelemetryFrame,
  evaluatePassWindow,
  summarizeTelemetryHistory,
  filterTelemetryHistory,
} from "../../src/telemetry.js";

test("parse une trame v1 nominale", () => {
  const res = parseTelemetryFrame("SAT1|BAT:85|TEMP:21|MODE:NOMINAL");
  assert.equal(res.valid, true);
  assert.equal(res.version, "v1");
  assert.equal(res.satId, "SAT1");
  assert.equal(res.battery, 85);
  assert.equal(res.temp, 21);
  assert.equal(res.alert, false);
});

test("parse une trame v2 avec champ SOLAR", () => {
  const res = parseTelemetryFrame("V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD");
  assert.equal(res.valid, true);
  assert.equal(res.version, "v2");
  assert.equal(res.solarActive, true);
  assert.equal(res.alert, false);
});

test("déclenche une alerte si batterie faible", () => {
  const res = parseTelemetryFrame("SAT1|BAT:15|TEMP:22|MODE:SAFE");
  assert.equal(res.valid, true);
  assert.equal(res.alert, true);
});

test("rejette une trame vide", () => {
  const res = parseTelemetryFrame("   ");
  assert.equal(res.valid, false);
});

test("rejette une trame sans |", () => {
  const res = parseTelemetryFrame("FOO");
  assert.equal(res.valid, false);
});

test("évalue correctement la fenêtre de passage", () => {
  assert.equal(evaluatePassWindow(20, 15).visible, true);
  assert.equal(evaluatePassWindow(10, 15).visible, false);
});

test("rejette une trame v1 tronquée sans champ TEMP", () => {
  const res = parseTelemetryFrame("SAT1|BAT:80|MODE:NOMINAL");
  assert.equal(res.valid, false);
});

test("rejette une trame sans champ BAT", () => {
  const res = parseTelemetryFrame("SAT1|TEMP:22|MODE:NOMINAL");
  assert.equal(res.valid, false);
});

test("rejette une trame avec valeur BAT ou TEMP non numérique", () => {
  const res = parseTelemetryFrame("SAT1|BAT:abc|TEMP:22|MODE:NOMINAL");
  assert.equal(res.valid, false);
});

test("compte le total de trames et le nombre d'alertes", () => {
  assert.deepEqual(summarizeTelemetryHistory([]), { total: 0, alerts: 0 });
  const frames = [
    parseTelemetryFrame("SAT1|BAT:80|TEMP:22|MODE:NOMINAL"),
    parseTelemetryFrame("SAT1|BAT:15|TEMP:22|MODE:SAFE"),
    parseTelemetryFrame("SAT2|BAT:70|TEMP:50|MODE:PAYLOAD"),
  ];
  assert.deepEqual(summarizeTelemetryHistory(frames), { total: 3, alerts: 2 });
});

test("filtre uniquement les trames en alerte lorsque demandé", () => {
  const nominal = parseTelemetryFrame("SAT1|BAT:80|TEMP:22|MODE:NOMINAL");
  const alertLowBat = parseTelemetryFrame("SAT1|BAT:15|TEMP:22|MODE:SAFE");
  const frames = [nominal, alertLowBat];

  assert.deepEqual(filterTelemetryHistory(frames, false), frames);
  assert.deepEqual(filterTelemetryHistory(frames, true), [alertLowBat]);
});
