import assert from "node:assert/strict";
import { after, test } from "node:test";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const vite = await createServer({ appType: "custom", configFile: false, logLevel: "silent", server: { middlewareMode: true } });
const { normalizeMeasurement, measurementStatus, measuredNumericValue, measurementResultLabel, enteredMeasurementCount, DETECTION_LABELS } = await vite.ssrLoadModule("/lib/metabolism.ts");
const { metaboliteChanges, comparisonQuality, normalizeLongitudinalDataset } = await vite.ssrLoadModule("/lib/longitudinal.ts");
const { buildFoodDiscussionGuide, buildFoodDiscussionBrief } = await vite.ssrLoadModule("/lib/food-guidance.ts");
const { CYCLE_NODES, CYCLE_STEPS, stepStatus } = await vite.ssrLoadModule("/lib/cycle.ts");
const { default: Dashboard } = await vite.ssrLoadModule("/app/components/LongitudinalDashboard.tsx");
const { trajectoryReview } = await vite.ssrLoadModule('/lib/trajectory-review.ts');
const { measurementContext, trajectoryUnitKey } = await vite.ssrLoadModule('/lib/measurement-context.ts');
const { displayDate, parseDisplayDate } = await vite.ssrLoadModule('/lib/date-format.ts');

test('creatinine units resolve only eligible result context without overwriting evidence', () => {
  const a = { id:'a',name:'A',sampleDate:'2026-01-01',labName:'Lab',notes:'',measurements:{citrate:{value:'100',unit:'mmol/mol Crea',low:'0',high:'200'},epa:{value:'1',unit:'%'}} };
  for (const unit of ['mmol/mol Crea', 'mmol/mol Cr', 'mmol/mol creatinine', ' mmol / mol CREA ']) {
    const d = {...a,measurements:{...a.measurements,citrate:{...a.measurements.citrate,unit}}};
    assert.equal(measurementContext(d,'citrate').context.specimenType,'Urine');
    assert.equal(measurementContext(d,'citrate').context.urineNormalization,'Creatinine corrected');
    assert.equal(trajectoryUnitKey(unit),'mmol/mol creatinine');
  }
  assert.equal(a.sampleContext,undefined);
  assert.equal(measurementContext(a,'epa').context.specimenType,undefined);
  assert.equal(measurementContext(a,'citrate').context.laboratoryMethod,undefined);
  for (const sampleContext of [{specimenType:'Serum'}, {urineNormalization:'Specific gravity corrected'}]) {
    assert.deepEqual(measurementContext({...a,sampleContext},'citrate').context,sampleContext);
  }
  assert.equal(measurementContext({...a,measurements:{citrate:{...a.measurements.citrate,unit:'mmol/L'}}},'citrate').inferred.length,0);
  const b = {...a,id:'b',sampleDate:'2026-05-01',measurements:{citrate:{...a.measurements.citrate,value:'50',unit:'mmol/mol Cr'}}};
  assert.deepEqual(trajectoryReview([a,b],'citrate').map(row=>row.issues.map(i=>i.field)),[['Laboratory method'],['Laboratory method']]);
  const html = renderToStaticMarkup(createElement(Dashboard,{datasets:[a,b],current:a,isDemo:false,rangeBasis:'lab',onLoad(){},onEdit(){}}));
  const start = html.indexOf('id="trajectory-citrate"');
  const card = html.slice(start,html.indexOf('</article>',start));
  assert.match(card,/height:50%/);
  assert.match(card,/recognised from the result unit/);
  assert.match(card,/Comparability not verified/);
  assert.match(card,/mmol\/mol Crea/);
});
test('trajectory review identifies missing fields and differing values in the affected examinations', () => {
  const a = { id:'a', name:'Baseline', sampleDate:'2026-01-01', labName:'Lab', notes:'', sampleContext:{specimenType:'Urine', laboratoryMethod:''}, measurements:{citrate:{value:'150', unit:'mg/L', low:'0', high:'100'}} };
  const b = { ...a, id:'b', name:'Follow-up', sampleDate:'2026-05-01', sampleContext:{specimenType:'Serum', laboratoryMethod:'LC-MS'}, measurements:{citrate:{...a.measurements.citrate,value:'75',unit:'mmol/L'}} };
  const review = trajectoryReview([a,b], 'citrate');
  assert.equal(review[0].dataset.id, 'a');
  assert.ok(review[0].issues.some(i=>i.field==='Laboratory method' && i.reason==='Not recorded'));
  assert.ok(review[0].issues.some(i=>i.field==='Specimen type' && i.value==='Urine' && i.reason==='Differs between examinations'));
  assert.ok(review[1].issues.some(i=>i.field==='Urine normalisation' && i.reason==='Not recorded'));
  assert.ok(review[1].issues.some(i=>i.field==='Unit' && i.value==='mmol/L'));
  const html = renderToStaticMarkup(createElement(Dashboard,{datasets:[a,b],current:a,isDemo:false,rangeBasis:'lab',onLoad(){},onEdit(){},onReviewExamination(){}}));
  const start=html.indexOf('id="trajectory-citrate"');
  const card=html.slice(start,html.indexOf('</article>',start));
  assert.match(card,/Values recorded; comparison unavailable/);
  assert.match(card,/Review examination details/);
  assert.match(card,/Baseline/);
  assert.match(card,/Follow-up/);
  assert.doesNotMatch(card,/class="trend-bars/);
  assert.deepEqual(trajectoryReview([{...a,measurements:{}}], 'citrate'), []);
});
test('trajectory bars survive missing context but not known specimen differences', () => {
  const a = { id: 'a', name: 'A', sampleDate: '2026-01-01', labName: 'Lab', notes: '', sampleContext: { specimenType: 'Serum', laboratoryMethod: 'LC-MS' }, measurements: { citrate: { value: '150', unit: 'mg/L', low: '0', high: '100' } } };
  for (const context of [{ specimenType: 'Urine' }, { laboratoryMethod: '' }, { urineNormalization: 'creatinine' }, {}]) {
    const b = { ...a, id: 'b', sampleDate: '2026-05-01', sampleContext: { ...a.sampleContext, ...context }, measurements: { citrate: { ...a.measurements.citrate, value: '75' } } };
    const html = renderToStaticMarkup(createElement(Dashboard, { datasets: [a,b], current: a, isDemo: false, rangeBasis: 'lab', onLoad() {}, onEdit() {} }));
    const start = html.indexOf('id="trajectory-citrate"');
    const card = html.slice(start, html.indexOf('</article>', start));
    assert.match(card, /<b>150<\/b>/);
    assert.match(card, /<b>75<\/b>/);
    if (context.specimenType) {
      assert.match(card, /Separate results — not a shared scale/);
      assert.doesNotMatch(card, /height:50%|height:100%/);
    } else {
      assert.match(card, /height:50%/);
      if (Object.keys(context).length) assert.match(card, /Comparability not verified/);
    }
  }
});
const { MeasurementDrawer } = await vite.ssrLoadModule("/app/components/KrebsExplorer.tsx");
const { importDatasetCsv, inspectDatasetCsv } = await vite.ssrLoadModule("/lib/csv.ts");
const { createLatestRequest } = await vite.ssrLoadModule("/lib/latest-request.ts");
const { validSampleDate, examinationValidationIssues, outcomeValue } = await vite.ssrLoadModule("/lib/examination-validation.ts");
const { handoffMeasurementLines } = await vite.ssrLoadModule("/lib/clinician-handoff.ts");
after(() => vite.close());

const { buildMarkerCombinationGuide, COMBINATION_COPY, COMBINATION_TRANSLATIONS } = await vite.ssrLoadModule("/lib/marker-combinations.ts");
const { compatibleFoodOptions } = await vite.ssrLoadModule("/lib/food-guidance.ts");
const { translateUiText } = await vite.ssrLoadModule("/app/components/LanguageProvider.tsx");
const pairDataset = () => ({ name: "Test", sampleDate: "2026-09-11", labName: "Test", notes: "",
  sampleContext: { specimenType: "Plasma", laboratoryMethod: "Test method" },
  measurements: Object.fromEntries(["epa", "dha"].map(id => [id, { value: "1", unit: "%", low: "2", high: "4", doctorLow: "0", doctorHigh: "5" }])) });

test("legacy BIO notes populate dedicated blood-examination fields without becoming metabolites", () => {
  const dataset = normalizeLongitudinalDataset({
    name: "First exams before Keto", sampleDate: "2025-11-21", labName: "Metabolomic Medicine",
    notes: "Biochemical and haematology panel (sample collected 21/11/2025 16:52; source: BIO report):\nCBC data",
    measurements: {},
  });
  assert.equal(Object.keys(dataset.bloodTests).length, 34);
  assert.deepEqual(dataset.bloodTests.wbc, {
    value: "3.46", unit: "x10^3/µL", referenceRange: "4.00-10.50",
    specimen: "Whole blood", method: "", note: "Leukopenia; verified microscopically by a doctor.",
  });
  assert.equal(dataset.bloodTests["anti-thyroglobulin"].value, "<2.00");
  assert.equal(dataset.bloodTestCollectedAt, "2025-11-21T16:52");
  assert.equal(Object.keys(dataset.measurements).length, 0);
});

test("CSV import restores dedicated blood examinations separately from metabolites", () => {
  const csv = "Metabolite;Value;Unit;Blood test ID;Blood test;Blood value;Blood unit;Blood reference;Blood specimen;Blood method;Blood note;Blood collection date and time;Blood report\n"
    + "Citrate;10;mmol/L;;;;;;;;;;\n"
    + ";;;wbc;White blood cells;3.46;x10^3/µL;4.00-10.50;Whole blood;;Leukopenia;2025-11-21T16:52;26661 BIO";
  const imported = importDatasetCsv(csv, "blood.csv");
  assert.equal(imported.importedCount, 2);
  assert.equal(imported.dataset.measurements.citrate.value, "10");
  assert.equal(imported.dataset.bloodTests.wbc.referenceRange, "4.00-10.50");
  assert.equal(imported.dataset.bloodTestReport, "26661 BIO");
});
test("marker combinations use only same-examination lab flags, not doctor targets", () => {
  const d = pairDataset();
  const omega = buildMarkerCombinationGuide(d)[0];
  assert.equal(omega.state, "matched");
  assert.equal(omega.foodOptions.length, 2);
  assert.equal(buildFoodDiscussionGuide(d, "doctor").length, 0);
  d.measurements.dha.value = "3";
  d.measurements.dha.doctorLow = "4";
  assert.equal(buildMarkerCombinationGuide(d)[0].state, "absent");
  delete d.measurements.dha;
  assert.equal(buildMarkerCombinationGuide(d)[0].state, "incomplete");
});
test("incomplete and invalid combination inputs never establish a pair", () => {
  for (const change of [ { unit: "" }, { value: "NaN" }, { value: "" }, { low: "5", high: "2" },
    { low: "", high: "" }, { low: "bad" }, { detectionState: "below-detection-limit" },
    { detectionState: "not-detected" }, { detectionState: "above-reportable-range" } ]) {
    const d = pairDataset(); Object.assign(d.measurements.dha, change);
    assert.equal(buildMarkerCombinationGuide(d)[0].state, "incomplete", JSON.stringify(change));
  }
  const d = pairDataset(); d.measurements.epa.value = "1,5";
  assert.equal(buildMarkerCombinationGuide(d)[0].state, "matched");
  d.measurements.epa.value = "2";
  assert.equal(buildMarkerCombinationGuide(d)[0].state, "absent");
});

test("combination rules require the bound for their requested direction", () => {
  const d = pairDataset();
  delete d.measurements.epa.low;
  assert.equal(buildMarkerCombinationGuide(d)[0].state, "incomplete");
  d.measurements.epa.low = "2";
  delete d.measurements.epa.high;
  assert.equal(buildMarkerCombinationGuide(d)[0].state, "matched");
  d.measurements.lactate = {value:"5",unit:"mmol/L",low:"1",high:""};
  d.measurements.pyruvate = {value:"5",unit:"mmol/L",low:"1",high:"4"};
  assert.equal(buildMarkerCombinationGuide(d)[2].state, "incomplete");
  d.measurements.lactate.high = "4";
  d.measurements.lactate.low = "";
  assert.equal(buildMarkerCombinationGuide(d)[2].state, "matched");
});

test("individual EPA/DHA cards and briefs share combination context safeguards", () => {
  const d = pairDataset();
  for (const context of [{}, {specimenType:"Urine",laboratoryMethod:"GC-MS"}, {specimenType:"Plasma",laboratoryMethod:" "}]) {
    d.sampleContext = context;
    for (const basis of ["lab", "doctor"]) {
      d.measurements.epa.doctorLow = "2";
      d.measurements.dha.doctorLow = "2";
      const items = buildFoodDiscussionGuide(d, basis);
      assert.equal(items.length, 2);
      for (const item of items) {
        assert.equal(item.tier, "context-first");
        assert.deepEqual(item.foodOptions, [{label:COMBINATION_COPY.withheld}]);
      }
      const brief = buildFoodDiscussionBrief(d,basis,items,"unrestricted",[],"2026-09-12");
      assert.match(brief, /Food examples withheld/);
      assert.doesNotMatch(brief, /sources such as salmon|Replace a processed-meat/);
    }
  }
  d.sampleContext = {specimenType:"Serum",laboratoryMethod:"Test"};
  assert.ok(buildFoodDiscussionGuide(d,"lab").every(x=>x.tier==="food-options"));
});
test("combination food examples require blood context and obey food-fit filters", () => {
  const d = pairDataset();
  const item = buildMarkerCombinationGuide(d)[0];
  assert.equal(compatibleFoodOptions(item, "vegan", []).some(x => x.contains?.includes("fish")), false);
  assert.equal(compatibleFoodOptions(item, "unrestricted", ["fish"]).some(x => x.contains?.includes("fish")), false);
  for (const sampleContext of [{}, { specimenType: "Urine", laboratoryMethod: "GC-MS" }, { specimenType: "Plasma" }]) {
    d.sampleContext = sampleContext;
    const result = buildMarkerCombinationGuide(d)[0];
    assert.equal(result.state, "matched");
    assert.equal(result.foodWithheld, true);
    assert.equal(result.foodOptions.length, 0);
  }
});
test("clinical-review pairs do not generate diets or ratios", () => {
  const d = pairDataset();
  for (const [id, value] of [["oxalate", "5"], ["citrate", "1"], ["lactate", "5"], ["pyruvate", "5"], ["methylmalonate", "5"], ["5-mthf", "1"]]) {
    d.measurements[id] = { value, unit: "test-unit", low: "2", high: "4" };
  }
  const results = buildMarkerCombinationGuide(d);
  assert.equal(results.filter(x => x.state === "matched").length, 4);
  assert.ok(results.slice(1).every(x => x.foodOptions.length === 0));
  assert.match(results[1].evidence, /spot organic-acid panel/i);
  assert.match(results[2].evidence, /No ratio is calculated/);
  assert.match(results[3].evidence, /Neither validates/);
});
test("brief includes combination evidence with doctor targets and preserves demo boundary", () => {
  const d = pairDataset();
  const brief = buildFoodDiscussionBrief(d, "doctor", [], "vegan", [], "2026-09-11", true);
  assert.match(brief, /FICTIONAL DEMONSTRATION/);
  assert.match(brief, /Marker combinations/);
  assert.match(brief, /AHA · 2018/);
  assert.match(brief, /laboratory ranges only/);
  assert.match(brief, /Cannot assess: incomplete results/);
  assert.doesNotMatch(brief, /Replace a processed-meat meal/);
});
test("all new combination explanations are translated into Greek", () => {
  for (const [english, greek] of Object.entries(COMBINATION_TRANSLATIONS)) {
    assert.equal(translateUiText(english), greek, english);
  }
  assert.equal(translateUiText(COMBINATION_COPY.heading), "Συνδυασμοί δεικτών");
});

test("CSV identity preserves distinct Greek names and canonically equivalent spelling", () => {
  const file = (a, b) => `Dataset,Sample date,Metabolite,Value,Unit\n${a},2026-09-01,Citrate,12,mmol/L\n${b},2026-09-01,Malate,8,mmol/L`;
  assert.throws(() => importDatasetCsv(file("Επίσκεψη Ι", "Επίσκεψη ΙΙ")), /multiple examinations/);
  assert.throws(() => inspectDatasetCsv(file("Επίσκεψη Ι", "Επίσκεψη ΙΙ")), /multiple examinations/);
  assert.equal(importDatasetCsv(file("Επίσκεψη", "Επίσκεψη".normalize("NFD"))).importedCount, 2);
});

test("CSV rejects unknown statuses instead of treating them as measured", () => {
  for (const state of ["pending", "not-detcted", "below quantification", "constructor"]) {
    assert.throws(() => importDatasetCsv(`Metabolite,Value,Result state\nCitrate,12,${state}`), /Unrecognised result state/);
  }
  assert.equal(importDatasetCsv("Metabolite,Value,Result state\nCitrate,12,").dataset.measurements.citrate.detectionState, "measured");
});

test("Not present assignments survive profile serialization and suppress detected columns", () => {
  const file = "Metabolite,Value,Unit,Lab high\nCitrate,12,mmol/L,10";
  const mapping = JSON.parse(JSON.stringify({ metabolite: "Metabolite", value: "Value", labHigh: null }));
  assert.equal(importDatasetCsv(file, "test.csv", mapping).dataset.measurements.citrate.high, "");
  assert.equal(importDatasetCsv(file).dataset.measurements.citrate.high, "10");
  assert.throws(() => importDatasetCsv(file, "test.csv", { metabolite: null }), /Assign a metabolite/);
  assert.throws(() => importDatasetCsv(file, "test.csv", { labHigh: "Absent column" }), /assigned column/);
});

test("history ignores late responses belonging to a previous examination", async () => {
  const source = await readFile(new URL("../app/components/KrebsExplorer.tsx", import.meta.url), "utf8");
  const fn = source.slice(source.indexOf("  async function toggleHistory("), source.indexOf("\n  return (", source.indexOf("  async function toggleHistory(")));
  const pending = new Map();
  const state = { id: null, history: [], loading: false };
  const request = { current: createLatestRequest() };
  const invoke = () => new Function("historyId", "historyRequest", "setHistoryId", "setHistory", "setHistoryLoading", "fetch", `${fn.replace("dataset: DatasetPayload", "dataset").replace(" as { revisions?: DatasetPayload[] }", "")} return toggleHistory;`)(state.id, request, id => { state.id = id; }, value => { state.history = value; }, value => { state.loading = value; }, url => new Promise(resolve => pending.set(url, resolve)));
  const a = invoke()({ id: "a" });
  const b = invoke()({ id: "b" });
  pending.get("/api/datasets/b/history")({ ok: true, json: async () => ({ revisions: ["b-version"] }) });
  await b;
  pending.get("/api/datasets/a/history")({ ok: true, json: async () => ({ revisions: ["a-version"] }) });
  await a;
  assert.equal(state.id, "b");
  assert.deepEqual(state.history, ["b-version"]);
  assert.equal(state.loading, false);
});

test("a failed or newer CSV selection invalidates earlier file contents", async () => {
  const source = await readFile(new URL("../app/components/KrebsExplorer.tsx", import.meta.url), "utf8");
  const fn = source.slice(source.indexOf("  async function chooseFile("), source.indexOf("\n  function applyProfile(", source.indexOf("  async function chooseFile(")));
  const state = {};
  const fields = ["File", "FileText", "Inspection", "Mapping", "SelectedProfileId", "ProfileName", "SaveProfile", "Error"];
  const choose = new Function("fileRequest", "profiles", "inspectDatasetCsv", ...fields.map(key => `set${key}`), `${fn.replace("nextFile?: File", "nextFile")} return chooseFile;`)({ current: createLatestRequest() }, [], inspectDatasetCsv, ...fields.map(key => value => { state[key] = value; }));
  const text = "Metabolite,Value\nCitrate,12";
  await choose({ name: "valid.csv", size: text.length, text: async () => text });
  assert.ok(state.Inspection);
  await choose({ name: "bad.csv", size: 4, text: async () => "junk" });
  assert.equal(state.File, null);
  assert.equal(state.FileText, "");
  assert.equal(state.Inspection, null);
  let finish;
  const old = choose({ name: "slow.csv", size: text.length, text: () => new Promise(resolve => { finish = resolve; }) });
  await choose({ name: "large.csv", size: 5_000_001 });
  finish(text);
  await old;
  assert.equal(state.Inspection, null);
  assert.match(state.Error, /larger than 5 MB/);
});

const result = (overrides = {}) => ({ value: "12", unit: "mmol/L", low: "0", high: "10", ...overrides });
const visit = (id, date, measurement = result()) => ({ id, name: id, sampleDate: date, labName: "Lab", notes: "", sampleContext: { specimenType: "Serum", laboratoryMethod: "LC-MS" }, measurements: { citrate: measurement } });

test("saving locks editor fields and close controls until the request finishes", () => {
  const props = { open: true, dataset: visit("edit", "2026-01-01"), onChange() {}, onClose() {}, onSave() {}, onCorrect() {}, notice: "", saving: true };
  const busy = renderToStaticMarkup(createElement(MeasurementDrawer, props));
  assert.match(busy, /<fieldset class="editor-save-lock" disabled="">/);
  assert.match(busy, /aria-label="Close" disabled=""/);
  assert.match(busy, /class="button secondary" disabled="">Review cycle/);
  assert.match(busy, /Saving…/);
  const idle = renderToStaticMarkup(createElement(MeasurementDrawer, { ...props, saving: false }));
  assert.match(idle, /<fieldset class="editor-save-lock">/);
  assert.doesNotMatch(idle, /aria-label="Close" disabled/);
  assert.match(idle, /Save as new examination/);
  assert.match(idle, /Correct existing examination/);
  assert.match(busy, /disabled="">Correct existing examination/);
});

test("context validation rejects impossible percentages, negative hours and malformed fields", () => {
  for (const adherence of ["-1", "101", "999", "abc"]) assert.ok(examinationValidationIssues({ intervention: { adherence } }).length);
  for (const adherence of ["", "0", "100", "99,5"]) assert.deepEqual(examinationValidationIssues({ intervention: { adherence } }), []);
  for (const fastingHours of ["-5", "abc"]) assert.ok(examinationValidationIssues({ sampleContext: { fastingHours } }).length);
  for (const fastingHours of ["", "0", "12,5"]) assert.deepEqual(examinationValidationIssues({ sampleContext: { fastingHours } }), []);
  for (const malformed of [null, [], { name: 2 }, { outcomes: { energy: 7 } }, { intervention: [] }, { sampleContext: null }]) {
    assert.ok(examinationValidationIssues(malformed).length);
  }
});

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
  assert.equal(metaboliteChanges(high, { ...high, id: "repeat-high" })[0].classification, "persistent");
  assert.equal(metaboliteChanges(normal, { ...normal, id: "repeat-normal" })[0].classification, "changed");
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
    const quality = comparisonQuality(a, { ...a, id: "b", sampleContext: { ...a.sampleContext, [field]: value } });
    assert.equal(quality.matchScore, 89);
    assert.equal(quality.level, "limited");
    assert.equal(quality.score, 54);
  }
  const urine = { ...a, sampleContext: { ...a.sampleContext, specimenType: "Urine", urineNormalization: "Creatinine" } };
  assert.equal(comparisonQuality(urine, { ...urine, id: "b", sampleContext: { ...urine.sampleContext, urineNormalization: "Uncorrected" } }).level, "limited");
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

test("recorded shifts remain visible when sample context is incomplete", () => {
  const context = { specimenType: "", laboratoryMethod: "", collectionKind: "", collectionTime: "", fastingHours: "", urineNormalization: "", exercise: "", recentIllness: "", medicationContext: "", menstrualContext: "" };
  const earlier = visit("earlier", "2026-01-01", result({ value: "178.7", unit: "mmol/mol Crea" }));
  const later = visit("later", "2026-05-01", result({ value: "40.6", unit: "mmol/mol Crea" }));
  earlier.sampleContext = context;
  later.sampleContext = context;
  const html = renderToStaticMarkup(createElement(Dashboard, { current: later, datasets: [earlier, later], isDemo: false, rangeBasis: "lab", onLoad() {}, onEdit() {} }));
  assert.match(html, /Largest recorded shifts/);
  assert.match(html, /Comparability not verified/);
  assert.match(html, /-77[.,]3%/);
});

test("self comparison never establishes a repeated pattern", () => {
  const a = visit("same", "2026-01-01");
  assert.deepEqual(metaboliteChanges(a, a), []);
  assert.deepEqual(metaboliteChanges(a, { ...a }), []);
  assert.equal(comparisonQuality(a, { ...a }).level, "insufficient");
  assert.equal(metaboliteChanges(a, { ...a, id: "different" })[0].classification, "persistent");
  const html = renderToStaticMarkup(createElement(Dashboard, { datasets: [a, { ...a, id: "different" }], current: a, isDemo: false, rangeBasis: "lab", onLoad() {}, onEdit() {} }));
  assert.match(html, /Same date · different examinations/);
});

test("food history requires compatible recorded specimen, method and urine context", () => {
  const a = visit("a", "2026-01-01");
  const b = visit("b", "2026-02-01");
  for (const context of [{ specimenType: "Urine", laboratoryMethod: "LC-MS" }, { specimenType: "Serum", laboratoryMethod: "Other" }, {}]) {
    assert.equal(buildFoodDiscussionGuide({ ...b, sampleContext: context }, "lab", [a])[0].historyKind, "context-review");
  }
  const urine = { specimenType: "Urine", laboratoryMethod: "GC-MS", urineNormalization: "Creatinine" };
  assert.equal(buildFoodDiscussionGuide({ ...b, sampleContext: { ...urine, urineNormalization: "Uncorrected" } }, "lab", [{ ...a, sampleContext: urine }])[0].historyKind, "context-review");
  assert.equal(buildFoodDiscussionGuide(b, "lab", [a])[0].historyKind, "recurring");
});

test("date validation rejects impossible dates and preserves valid leap days", () => {
  for (const date of ["2026-02-31", "2025-02-29", "2026-31-12", "nonsense"]) {
    assert.equal(validSampleDate(date), false);
    assert.ok(examinationValidationIssues({ sampleDate: date }).length);
  }
  assert.equal(validSampleDate("2024-02-29"), true);
  assert.deepEqual(examinationValidationIssues({ sampleDate: "" }), []);
  for (const date of ["31/02/2026", "12/31/2026", "2026-02-31"]) {
    assert.throws(() => importDatasetCsv(`Metabolite,Result,Sample date\nCitrate,12,${date}`, "date.csv"), /Invalid date/);
  }
  assert.equal(importDatasetCsv("Metabolite,Result,Sample date\nCitrate,12,29/02/2024", "date.csv").dataset.sampleDate, "2024-02-29");
});

test("invalid outcomes are rejected on import and excluded from numerical charts", () => {
  for (const score of ["0", "99", "-2", "bad"]) {
    assert.equal(outcomeValue("energy", score), null);
    assert.ok(examinationValidationIssues({ outcomes: { energy: score } }).length);
    assert.throws(() => importDatasetCsv(`Metabolite,Result,Energy score\nCitrate,12,${score}`, "score.csv"), /score from 1 to 10/);
  }
  assert.equal(outcomeValue("energy", "10"), 10);
  assert.equal(outcomeValue("weightKg", "-1"), null);
  assert.equal(outcomeValue("weightKg", "75,5"), 75.5);
  const a = { ...visit("a", "2026-01-01"), outcomes: { energy: "99" } };
  const html = renderToStaticMarkup(createElement(Dashboard, { datasets: [a, visit("b", "2026-02-01")], current: a, isDemo: false, rangeBasis: "lab", onLoad() {}, onEdit() {} }));
  assert.doesNotMatch(html, /height:990%/);
  assert.match(html, /energy: enter a score from 1 to 10/);
});

test("readiness identifies missing units rather than reporting complete readiness", () => {
  const a = visit("a", "2026-01-01", result({ unit: "" }));
  const b = visit("b", "2026-02-01", result({ unit: "" }));
  const html = renderToStaticMarkup(createElement(Dashboard, { datasets: [a, b], current: a, isDemo: false, rangeBasis: "lab", onLoad() {}, onEdit() {} }));
  assert.doesNotMatch(html, /Data readiness score 100 percent/);
  assert.match(html, /2 measured results have no recorded unit/);
});

test("handoffs retain the actual range basis, endpoints, values and units", () => {
  const a = visit("a", "2026-01-01", result({ doctorLow: "20", doctorHigh: "30" }));
  const b = visit("b", "2026-02-01", result({ value: "22", doctorLow: "20", doctorHigh: "30" }));
  const lab = handoffMeasurementLines(a, b, "lab").join("\n");
  const doctor = handoffMeasurementLines(a, b, "doctor").join("\n");
  assert.match(lab, /Range basis: Laboratory range/);
  assert.match(lab, /range 0 to 10 mmol\/L/);
  assert.match(doctor, /Range basis: Doctor target/);
  assert.match(doctor, /12 mmol\/L \(range 20 to 30 mmol\/L; low\)/);
  assert.match(doctor, /22 mmol\/L \(range 20 to 30 mmol\/L; normal\)/);
  assert.match(doctor, /Moved into range/);
});
test('calendar dates display and parse only as day/month/year', () => {
  assert.equal(displayDate('2026-04-23'), '23/04/2026');
  assert.equal(parseDisplayDate('23/04/2026'), '2026-04-23');
  assert.equal(parseDisplayDate('29/02/2024'), '2024-02-29');
  assert.equal(parseDisplayDate('04/23/2026'), null);
  assert.equal(parseDisplayDate('31/02/2026'), null);
});
