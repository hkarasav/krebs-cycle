import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  configFile: false,
  logLevel: "silent",
  server: { middlewareMode: true },
});
const {
  comparableOutcomeChange,
  comparisonQuality,
  metaboliteChanges,
  recordedMetaboliteComparisons,
} = await vite.ssrLoadModule("/lib/longitudinal.ts");

after(async () => {
  await vite.close();
});

test("comparison with changed limits requires review for both range bases", () => {
  const a = examination({ id: 'a', measurements: { citrate: { value: '150', unit: 'mg/L', low: '0', high: '100', doctorLow: '0', doctorHigh: '100' } } });
  for (const basis of ['lab', 'doctor']) {
    const key = basis === 'lab' ? 'high' : 'doctorHigh';
    const b = examination({ id: 'b', measurements: { citrate: { ...a.measurements.citrate, [key]: '200' } } });
    assert.equal(metaboliteChanges(a, b, basis)[0].classification, 'range-needed');
    assert.equal(metaboliteChanges(a, b, basis)[0].delta, 0);
    b.measurements.citrate[key] = '100,0';
    b.measurements.citrate.value = '75';
    assert.equal(metaboliteChanges(a, b, basis)[0].classification, 'improved');
    b.measurements.citrate[key] = '';
    assert.equal(metaboliteChanges(a, b, basis)[0].classification, 'range-needed');
  }
});

test("comparison suppresses numerical changes for incompatible or missing context", () => {
  const a = examination({ id: 'a', measurements: { citrate: { value: '150', unit: 'mg/L', low: '0', high: '100' } } });
  for (const context of [{specimenType: 'urine'}, {specimenType: ''}, {laboratoryMethod: 'GC-MS'}, {laboratoryMethod: ''}, {urineNormalization: 'creatinine'}]) {
    const b = examination({ id: 'b', measurements: { citrate: { ...a.measurements.citrate, value: '75' } }, sampleContext: { ...a.sampleContext, ...context } });
    assert.deepEqual(metaboliteChanges(a, b), []);
  }
});

test("comparison CSV rows retain same-unit values when context is incomplete", () => {
  const a = examination({ id: 'a', measurements: { citrate: { value: '178.7', unit: 'mmol/mol Crea', low: '100', high: '350' } }, sampleContext: { specimenType: '', laboratoryMethod: '', urineNormalization: '' } });
  const b = examination({ id: 'b', measurements: { citrate: { value: '40.6', unit: 'mmol/mol Crea', low: '100', high: '350' } }, sampleContext: { specimenType: '', laboratoryMethod: '', urineNormalization: '' } });
  const rows = recordedMetaboliteComparisons(a, b);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].comparable, false);
  assert.equal(rows[0].classification, 'not-comparable');
  assert.deepEqual(rows[0].contextIssues, ['laboratoryMethod']);
  assert.equal(rows[0].delta, -138.1);
  assert.deepEqual(metaboliteChanges(a, b), []);
});

function examination(overrides = {}) {
  return {
    name: "Examination",
    sampleDate: "2026-01-01",
    labName: "Example laboratory",
    notes: "",
    measurements: {},
    sampleContext: {
      specimenType: "Serum",
      laboratoryMethod: "LC-MS",
      collectionKind: "Single sample",
      collectionTime: "08:00",
      fastingHours: "10",
      urineNormalization: "",
      exercise: "No strenuous exercise for 24 hours",
      recentIllness: "None",
      medicationContext: "No change",
      menstrualContext: "",
    },
    ...overrides,
  };
}

test("comparison quality separates recorded context from matching context", () => {
  const earlier = examination();
  const later = examination({ sampleDate: "2026-05-01" });
  const quality = comparisonQuality(earlier, later);

  assert.equal(quality.completenessScore, 100);
  assert.equal(quality.matchScore, 100);
  assert.equal(quality.score, 100);
  assert.equal(quality.level, "high");
});

test("entirely missing context produces no artificial match", () => {
  const emptyContext = {
    specimenType: "",
    laboratoryMethod: "",
    collectionKind: "",
    collectionTime: "",
    fastingHours: "",
    urineNormalization: "",
    exercise: "",
    recentIllness: "",
    medicationContext: "",
    menstrualContext: "",
  };
  const quality = comparisonQuality(
    examination({ labName: "", sampleContext: emptyContext }),
    examination({ labName: "", sampleContext: emptyContext }),
  );

  assert.equal(quality.completenessScore, 0);
  assert.equal(quality.score, 0);
  assert.equal(quality.matchScore, null);
  assert.equal(quality.comparedFieldCount, 0);
  assert.equal(quality.recordedValueCount, 0);
  assert.equal(quality.level, "insufficient");
  assert.ok(quality.reasons.some((reason) => reason.includes("Fasting duration")));
});

test("blank, absent and whitespace illness context is missing, not a match", () => {
  for (const missing of ["", undefined, "   "]) {
    const context = { ...examination().sampleContext, recentIllness: missing };
    const quality = comparisonQuality(
      examination({ sampleContext: context }),
      examination({ sampleContext: context }),
    );
    assert.equal(quality.completenessScore, 89);
    assert.equal(quality.recordedValueCount, 16);
    assert.equal(quality.comparedFieldCount, 8);
    assert.equal(quality.matchScore, 100);
    assert.ok(quality.reasons.includes("Recent illness, stress or poor sleep was not fully recorded."));
  }
});

test("illness context on one side counts as recorded but is not compared", () => {
  const quality = comparisonQuality(
    examination(),
    examination({ sampleContext: { ...examination().sampleContext, recentIllness: "" } }),
  );
  assert.equal(quality.completenessScore, 94);
  assert.equal(quality.recordedValueCount, 17);
  assert.equal(quality.comparedFieldCount, 8);
  assert.ok(quality.reasons.includes("Recent illness, stress or poor sleep was not fully recorded."));
});

test("explicit illness context is compared without changing saved values", () => {
  const earlier = examination();
  const later = examination({ sampleContext: { ...examination().sampleContext, recentIllness: " none " } });
  const before = JSON.stringify([earlier, later]);
  assert.equal(comparisonQuality(earlier, later).comparedFieldCount, 9);
  assert.equal(comparisonQuality(earlier, later).matchScore, 100);
  assert.equal(JSON.stringify([earlier, later]), before);
  later.sampleContext.recentIllness = "Recent cold";
  const changed = comparisonQuality(earlier, later);
  assert.equal(changed.matchScore, 89);
  assert.ok(changed.reasons.includes("Recent illness, stress or poor sleep changed between examinations."));
});

test("matching laboratory alone cannot hide missing context", () => {
  const quality = comparisonQuality(
    examination({ sampleContext: undefined }),
    examination({ sampleContext: undefined }),
  );
  assert.equal(quality.completenessScore, 11);
  assert.equal(quality.comparedFieldCount, 1);
  assert.equal(quality.matchScore, 100);
  assert.equal(quality.level, "insufficient");
});

test("collection and medication differences affect recorded-context matching", () => {
  const earlier = examination();
  const later = examination({
    sampleContext: {
      ...examination().sampleContext,
      collectionTime: "15:00",
      fastingHours: "4",
      exercise: "Hard training the previous evening",
      medicationContext: "Dose changed",
    },
  });
  const quality = comparisonQuality(earlier, later);

  assert.equal(quality.completenessScore, 100);
  assert.ok(quality.matchScore < 80);
  assert.ok(quality.reasons.some((reason) => reason.includes("Collection time changed")));
  assert.ok(quality.reasons.some((reason) => reason.includes("Medication context changed")));
});

test("outcome change uses only domains scored at both examinations", () => {
  const change = comparableOutcomeChange(
    { energy: "4", sleep: "" },
    { energy: "6", sleep: "9" },
  );

  assert.deepEqual(change?.domains, ["Energy"]);
  assert.equal(change?.delta, 2);
});

test("lower pain is represented as an improvement", () => {
  const change = comparableOutcomeChange(
    { pain: "8" },
    { pain: "4" },
  );

  assert.deepEqual(change?.domains, ["Pain or headaches"]);
  assert.equal(change?.delta, 4);
});

test("outcome change is unavailable without a shared valid domain", () => {
  assert.equal(
    comparableOutcomeChange({ energy: "4" }, { sleep: "7" }),
    null,
  );
  assert.equal(
    comparableOutcomeChange({ energy: "20" }, { energy: "7" }),
    null,
  );
});
