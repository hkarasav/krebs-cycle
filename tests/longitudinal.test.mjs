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
} = await vite.ssrLoadModule("/lib/longitudinal.ts");

after(async () => {
  await vite.close();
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
      recentIllness: "",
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

test("missing context cannot be hidden by one matching field", () => {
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

  assert.ok(quality.completenessScore < 20);
  assert.ok(quality.score < 20);
  assert.equal(quality.level, "insufficient");
  assert.ok(quality.reasons.some((reason) => reason.includes("Fasting duration")));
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
