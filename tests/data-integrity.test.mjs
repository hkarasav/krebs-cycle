import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const vite = await createServer({ appType: "custom", configFile: false, logLevel: "silent", server: { middlewareMode: true } });
const { normalizeMeasurement, measurementStatus, measuredNumericValue, measurementResultLabel, enteredMeasurementCount, DETECTION_LABELS } = await vite.ssrLoadModule("/lib/metabolism.ts");
const { metaboliteChanges, comparisonQuality } = await vite.ssrLoadModule("/lib/longitudinal.ts");
const { buildFoodDiscussionGuide, buildFoodDiscussionBrief } = await vite.ssrLoadModule("/lib/food-guidance.ts");
const { CYCLE_NODES, CYCLE_STEPS, stepStatus } = await vite.ssrLoadModule("/lib/cycle.ts");
const { default: Dashboard } = await vite.ssrLoadModule("/app/components/LongitudinalDashboard.tsx");
const { importDatasetCsv } = await vite.ssrLoadModule("/lib/csv.ts");
after(() => vite.close());

const result = (overrides = {}) => ({ value: "12", unit: "mmol/L", low: "0", high: "10", ...overrides });
const visit = (id, date, measurement = result()) => ({ id, name: id, sampleDate: date, labName: "Lab", notes: "", measurements: { citrate: measurement } });

test("missing ranges never imply movement into or out of range", () => {
  const high = visit("high", "2026-01-01");
  const unscored = visit("unscored", "2026-02-01", result({ value: "15", low: "", high: "" }));
  for (const [a, b] of [[high, unscored], [unscored, high]]) {
    const change = metaboliteChanges(a, b)[0];
    assert.equal(change.classification, "range-needed");
    assert.notEqual(change.percent, null);
  }
  const normal = visit("normal", "2026-03-01", result({ value: "5" }));
  assert.equal(metaboliteChanges(high, normal)[0].classification, "improved");
  assert.equal(metaboliteChanges(normal, high)[0].classification, "new");
  assert.equal(metaboliteChanges(high, high)[0].classification, "persistent");
  assert.equal(metaboliteChanges(normal, normal)[0].classification, "changed");
  assert.equal(metaboliteChanges(high, normal, "doctor")[0].classification, "range-needed");
});

test("numerical comparisons require explicit matching units", () => {
  for (const [left, right] of [["", ""], [" ", ""], ["mmol/L", ""], ["mmol/L", "mg/L"]]) {
    assert.deepEqual(metaboliteChanges(visit("a", "", result({ unit: left })), visit("b", "", result({ unit: right }))), []);
  }
  assert.equal(metaboliteChanges(visit("a", "", result({ unit: " mmol/L " })), visit("b", "", result({ unit: "MMOL/L" }))).length, 1);
});

for (const [state, label] of Object.entries(DETECTION_LABELS)) {
  test(`${state} stays distinct and never becomes a numerical result`, () => {
    const stale = result({ detectionState: state, notDetected: true });
    const normalized = normalizeMeasurement(stale);
    assert.equal(normalized.value, "");
    assert.equal(measurementStatus(stale), state);
    assert.equal(measurementStatus(normalized), state);
    assert.equal(measurementResultLabel(normalized), label);
    assert.equal(measuredNumericValue(stale), null);
    assert.equal(enteredMeasurementCount({ citrate: normalized }), state === "not-tested" ? 0 : 1);
    assert.deepEqual(metaboliteChanges(visit("a", "", stale), visit("b", "")), []);
    assert.deepEqual(buildFoodDiscussionGuide(visit("a", "", stale), "lab"), []);
    const citrateNode = CYCLE_NODES.find((node) => node.measurementId === "citrate");
    const step = CYCLE_STEPS.find((item) => item.from === citrateNode.id && CYCLE_NODES.find((node) => node.id === item.to)?.measurementId);
    const downstreamId = CYCLE_NODES.find((node) => node.id === step.to).measurementId;
    assert.equal(stepStatus(step, { citrate: stale, [downstreamId]: result({ value: "5" }) }, "lab"), "insufficient");
    const imported = importDatasetCsv(`Metabolite,Result state,Unit\nCitrate,${state},mmol/L`, "states.csv");
    assert.equal(imported.dataset.measurements.citrate.detectionState, state);
  });
}

test("explicit measured state takes precedence over a stale legacy flag", () => {
  assert.equal(measurementStatus(result({ detectionState: "measured", notDetected: true })), "high");
  assert.equal(measurementStatus(result({ notDetected: true })), "not-detected");
  assert.equal(enteredMeasurementCount({ citrate: result({ value: "" }) }), 0);
});

test("critical context differences cannot receive a high quality headline", () => {
  const a = { ...visit("a", "2026-01-01"), sampleContext: { specimenType: "Serum", laboratoryMethod: "LC-MS", collectionKind: "Spot", collectionTime: "08:00", fastingHours: "10", exercise: "None", recentIllness: "None", medicationContext: "None" } };
  for (const [field, value] of [["specimenType", "Whole blood"], ["laboratoryMethod", "GC-MS"]]) {
    const quality = comparisonQuality(a, { ...a, sampleContext: { ...a.sampleContext, [field]: value } });
    assert.equal(quality.matchScore, 89);
    assert.equal(quality.level, "limited");
    assert.equal(quality.score, 54);
  }
  const urine = { ...a, sampleContext: { ...a.sampleContext, specimenType: "Urine", urineNormalization: "Creatinine" } };
  assert.equal(comparisonQuality(urine, { ...urine, sampleContext: { ...urine.sampleContext, urineNormalization: "Uncorrected" } }).level, "limited");
});

test("food history ends at the loaded examination, with no future predecessor", () => {
  const current = visit("current", "2026-02-01");
  const earlier = visit("earlier", "2026-01-01", result({ value: "5" }));
  const future = visit("future", "2026-03-01");
  const sameDay = visit("same-day", current.sampleDate);
  const undated = visit("undated", "");
  const card = buildFoodDiscussionGuide(current, "lab", [future, sameDay, undated, current, earlier])[0];
  assert.equal(card.historyKind, "newly-outside");
  assert.deepEqual(card.history.map((point) => point.key), ["earlier", "current"]);
  assert.equal(buildFoodDiscussionGuide({ ...current, sampleDate: "" }, "lab", [earlier, future])[0].historyKind, "single");
  assert.equal(buildFoodDiscussionGuide(current, "lab", [visit("older-high", "2026-01-01")])[0].historyKind, "recurring");
});

test("demo food history excludes real visits and labels downloaded briefs", () => {
  const demo = visit("demo", "2026-02-01");
  const real = visit("PRIVATE VISIT", "2026-01-01");
  const cards = buildFoodDiscussionGuide(demo, "lab", [real], true);
  assert.equal(cards[0].historyKind, "single");
  const brief = buildFoodDiscussionBrief(demo, "lab", cards, "unrestricted", [], "7 September 2026", true);
  assert.match(brief, /FICTIONAL DEMONSTRATION/);
  assert.doesNotMatch(brief, /PRIVATE VISIT/);
});

test("rendered clinician report is disabled for demo and single-visit timelines", () => {
  const current = visit("a", "2026-01-01");
  const datasets = [current, visit("b", "2026-02-01")];
  const render = (isDemo, saved) => renderToStaticMarkup(createElement(Dashboard, { current, datasets: saved, isDemo, rangeBasis: "lab", onLoad() {}, onEdit() {} }));
  for (const html of [render(true, datasets), render(false, [current])]) {
    assert.match(html, /<button[^>]*disabled=""[^>]*>Clinician report<\/button>/);
    assert.match(html, /Clinician reports are unavailable for fictional data/);
  }
  assert.match(render(false, datasets), /<button class="button primary">Clinician report<\/button>/);
});
