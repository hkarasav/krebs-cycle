import { type DatasetPayload } from "./metabolism";

export type BloodTestCategory =
  | "Complete blood count"
  | "Glucose metabolism"
  | "Lipids"
  | "Iron and minerals"
  | "Thyroid and parathyroid";

export type BloodTestDefinition = {
  id: string;
  name: string;
  shortName?: string;
  category: BloodTestCategory;
  defaultSpecimen: string;
};

export type BloodTestResult = {
  value: string;
  unit: string;
  referenceRange: string;
  specimen: string;
  method: string;
  note: string;
};

export const BLOOD_TEST_CATEGORIES: BloodTestCategory[] = [
  "Complete blood count",
  "Glucose metabolism",
  "Lipids",
  "Iron and minerals",
  "Thyroid and parathyroid",
];

export const BLOOD_TESTS: BloodTestDefinition[] = [
  { id: "wbc", name: "White blood cells", shortName: "WBC", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "neutrophils-percent", name: "Neutrophils", shortName: "NEUT %", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "neutrophils-absolute", name: "Neutrophils, absolute", shortName: "NEUT abs", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "lymphocytes-percent", name: "Lymphocytes", shortName: "LYMPH %", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "lymphocytes-absolute", name: "Lymphocytes, absolute", shortName: "LYMPH abs", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "monocytes-percent", name: "Monocytes", shortName: "MONO %", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "monocytes-absolute", name: "Monocytes, absolute", shortName: "MONO abs", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "eosinophils-percent", name: "Eosinophils", shortName: "EOS %", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "eosinophils-absolute", name: "Eosinophils, absolute", shortName: "EOS abs", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "basophils-percent", name: "Basophils", shortName: "BASO %", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "basophils-absolute", name: "Basophils, absolute", shortName: "BASO abs", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "rbc", name: "Red blood cells", shortName: "RBC", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "haemoglobin", name: "Haemoglobin", shortName: "HGB", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "haematocrit", name: "Haematocrit", shortName: "HCT", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "mcv", name: "Mean corpuscular volume", shortName: "MCV", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "mch", name: "Mean corpuscular haemoglobin", shortName: "MCH", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "mchc", name: "Mean corpuscular haemoglobin concentration", shortName: "MCHC", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "rdw", name: "Red-cell distribution width", shortName: "RDW", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "platelets", name: "Platelets", shortName: "PLT", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "mpv", name: "Mean platelet volume", shortName: "MPV", category: "Complete blood count", defaultSpecimen: "Whole blood" },
  { id: "hba1c", name: "Glycated haemoglobin", shortName: "HbA1c", category: "Glucose metabolism", defaultSpecimen: "Whole blood" },
  { id: "total-cholesterol", name: "Total cholesterol", category: "Lipids", defaultSpecimen: "Serum" },
  { id: "triglycerides", name: "Triglycerides", category: "Lipids", defaultSpecimen: "Serum" },
  { id: "hdl-cholesterol", name: "HDL cholesterol", shortName: "HDL-C", category: "Lipids", defaultSpecimen: "Serum" },
  { id: "ldl-cholesterol", name: "LDL cholesterol", shortName: "LDL-C", category: "Lipids", defaultSpecimen: "Serum" },
  { id: "apolipoprotein-b", name: "Apolipoprotein B", shortName: "ApoB", category: "Lipids", defaultSpecimen: "Serum" },
  { id: "uric-acid-blood", name: "Uric acid", category: "Iron and minerals", defaultSpecimen: "Serum" },
  { id: "total-calcium", name: "Total calcium", category: "Iron and minerals", defaultSpecimen: "Serum" },
  { id: "serum-iron", name: "Serum iron", category: "Iron and minerals", defaultSpecimen: "Serum" },
  { id: "ferritin", name: "Ferritin", category: "Iron and minerals", defaultSpecimen: "Serum" },
  { id: "pth", name: "Parathyroid hormone", shortName: "PTH", category: "Thyroid and parathyroid", defaultSpecimen: "Plasma" },
  { id: "tsh", name: "Thyroid-stimulating hormone", shortName: "TSH", category: "Thyroid and parathyroid", defaultSpecimen: "Serum" },
  { id: "anti-thyroglobulin", name: "Anti-thyroglobulin antibodies", shortName: "anti-Tg", category: "Thyroid and parathyroid", defaultSpecimen: "Serum" },
  { id: "anti-tpo", name: "Anti-thyroid peroxidase antibodies", shortName: "anti-TPO", category: "Thyroid and parathyroid", defaultSpecimen: "Serum" },
];

export const EMPTY_BLOOD_TEST: BloodTestResult = {
  value: "",
  unit: "",
  referenceRange: "",
  specimen: "",
  method: "",
  note: "",
};

export function normalizeBloodTest(result?: Partial<BloodTestResult>): BloodTestResult {
  return {
    value: result?.value?.trim() ?? "",
    unit: result?.unit?.trim() ?? "",
    referenceRange: result?.referenceRange?.trim() ?? "",
    specimen: result?.specimen?.trim() ?? "",
    method: result?.method?.trim() ?? "",
    note: result?.note?.trim() ?? "",
  };
}

export function normalizeBloodTests(results?: Record<string, BloodTestResult>) {
  const allowed = new Set(BLOOD_TESTS.map((definition) => definition.id));
  return Object.fromEntries(
    Object.entries(results ?? {})
      .filter(([id]) => allowed.has(id))
      .map(([id, result]) => [id, normalizeBloodTest(result)]),
  );
}

export function enteredBloodTestCount(results?: Record<string, BloodTestResult>) {
  return Object.values(results ?? {}).filter((result) => result.value.trim()).length;
}

const FIRST_BIO_RESULTS: Record<string, BloodTestResult> = Object.fromEntries([
  ["wbc", "3.46", "x10^3/µL", "4.00-10.50", "Whole blood", "Leukopenia; verified microscopically by a doctor."],
  ["neutrophils-percent", "48.7", "%", "40.0-75.0", "Whole blood", ""],
  ["neutrophils-absolute", "1.69", "K/µL", "2.50-7.50", "Whole blood", ""],
  ["lymphocytes-percent", "35.9", "%", "20.0-45.0", "Whole blood", ""],
  ["lymphocytes-absolute", "1.24", "K/µL", "1.00-3.50", "Whole blood", ""],
  ["monocytes-percent", "9.9", "%", "2.0-10.0", "Whole blood", ""],
  ["monocytes-absolute", "0.34", "K/µL", "0.20-0.80", "Whole blood", ""],
  ["eosinophils-percent", "4.3", "%", "0.0-7.0", "Whole blood", ""],
  ["eosinophils-absolute", "0.15", "K/µL", "0.04-0.66", "Whole blood", ""],
  ["basophils-percent", "1.2", "%", "0.0-2.3", "Whole blood", ""],
  ["basophils-absolute", "0.04", "K/µL", "0.02-0.15", "Whole blood", ""],
  ["rbc", "4.30", "x10^6/µL", "4.40-6.30", "Whole blood", ""],
  ["haemoglobin", "14.4", "g/dL", "13.0-17.6", "Whole blood", ""],
  ["haematocrit", "42.7", "%", "40.0-52.0", "Whole blood", ""],
  ["mcv", "99.3", "fL", "77.0-100.0", "Whole blood", ""],
  ["mch", "33.5", "pg", "26.0-34.5", "Whole blood", ""],
  ["mchc", "33.7", "g/dL", "31.6-36.0", "Whole blood", ""],
  ["rdw", "12.3", "%", "11.5-15.1", "Whole blood", ""],
  ["platelets", "157", "x10^3/µL", "140-450", "Whole blood", ""],
  ["mpv", "10.0", "fL", "7.0-12.8", "Whole blood", ""],
  ["hba1c", "5.2", "%", "Normal <=5.7; prediabetes 5.8-6.4; diabetes >=6.5", "Whole blood", ""],
  ["total-cholesterol", "245", "mg/dL", "Desirable <170; borderline-high 170-199; high >199", "Serum", ""],
  ["triglycerides", "67", "mg/dL", "Normal <150; borderline-high 150-199; high 200-499; dangerously high >=500", "Serum", ""],
  ["hdl-cholesterol", "63", "mg/dL", "<40 major risk factor; >=60 protective factor", "Serum", ""],
  ["ldl-cholesterol", "163", "mg/dL", "Targets: moderate risk <100; high risk <70; very-high risk <55. Acceptable 100-129; borderline-high 130-159; high 160-189; dangerously high >=190", "Serum", ""],
  ["apolipoprotein-b", "114", "mg/dL", "49-173", "Serum", ""],
  ["uric-acid-blood", "4.7", "mg/dL", "3.5-7.2", "Serum", ""],
  ["total-calcium", "9.5", "mg/dL", "8.4-10.2", "Serum", ""],
  ["serum-iron", "127", "µg/dL", "65-175", "Serum", ""],
  ["ferritin", "132.2", "ng/mL", "30.0-400.0", "Serum", ""],
  ["pth", "35.0", "pg/mL", "17.5-100.0", "Plasma", ""],
  ["tsh", "1.00", "µIU/mL", "0.35-4.94", "Serum", ""],
  ["anti-thyroglobulin", "<2.00", "IU/mL", "<4.11", "Serum", ""],
  ["anti-tpo", "<3.00", "IU/mL", "<5.61", "Serum", ""],
].map(([id, value, unit, referenceRange, specimen, note]) => [id, { value, unit, referenceRange, specimen, method: "", note }]));

const FIRST_BIO_MARKER = "Biochemical and haematology panel (sample collected 21/11/2025 16:52; source: BIO report):";

export function migrateLegacyBloodPanel(dataset: DatasetPayload): DatasetPayload {
  if (Object.keys(dataset.bloodTests ?? {}).length || !dataset.notes?.includes(FIRST_BIO_MARKER)) return dataset;
  return {
    ...dataset,
    bloodTestCollectedAt: dataset.bloodTestCollectedAt || "2025-11-21T16:52",
    bloodTestReport: dataset.bloodTestReport || "26661 BIO",
    bloodTests: FIRST_BIO_RESULTS,
  };
}
