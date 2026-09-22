import { type BloodTestResult } from "./blood-tests";

export type MetaboliteCategory =
  | "Krebs cycle"
  | "Carbohydrate & ketones"
  | "Organic acids"
  | "Fatty acids · ω3/ω6"
  | "Fatty acids · mono"
  | "Fatty acids · saturated"
  | "Micronutrients";

export type MetaboliteDefinition = {
  id: string;
  name: string;
  shortName?: string;
  category: MetaboliteCategory;
  aliases?: string[];
  unitHint?: string;
  note?: string;
};

export type Measurement = {
  value: string;
  unit: string;
  low: string;
  high: string;
  doctorLow?: string;
  doctorHigh?: string;
  notDetected?: boolean;
  detectionState?: DetectionState;
  detectionLimit?: string;
};

export type DetectionState =
  | "measured"
  | "not-tested"
  | "not-detected"
  | "below-detection-limit"
  | "below-quantification-limit"
  | "present-not-quantifiable"
  | "above-reportable-range";

export type SampleContext = {
  specimenType: string;
  laboratoryMethod: string;
  collectionKind: string;
  collectionTime: string;
  fastingHours: string;
  urineNormalization: string;
  exercise: string;
  recentIllness: string;
  medicationContext: string;
  menstrualContext: string;
};

export type InterventionContext = {
  planName: string;
  startDate: string;
  foodsIncreased: string;
  foodsReduced: string;
  supplements: string;
  medicationChanges: string;
  exerciseChanges: string;
  adherence: string;
  significantEvents: string;
  clinicianNote: string;
};

export type PatientOutcomes = {
  energy: string;
  sleep: string;
  digestion: string;
  mood: string;
  exerciseTolerance: string;
  pain: string;
  weightKg: string;
  waistCm: string;
  primaryGoals: string;
};

export type DatasetPayload = {
  id?: string;
  name: string;
  sampleDate: string;
  labName: string;
  notes: string;
  measurements: Record<string, Measurement>;
  sampleContext?: Partial<SampleContext>;
  intervention?: Partial<InterventionContext>;
  outcomes?: Partial<PatientOutcomes>;
  bloodTestCollectedAt?: string;
  bloodTestReport?: string;
  bloodTests?: Record<string, BloodTestResult>;
  createdAt?: string;
  updatedAt?: string;
  revisionCount?: number;
};

export type MeasurementStatus =
  | "high"
  | "normal"
  | "low"
  | "unscored"
  | Exclude<DetectionState, "measured">
  | "unmeasured";

export type RangeBasis = "lab" | "doctor";

export const CATEGORY_ORDER: MetaboliteCategory[] = [
  "Krebs cycle",
  "Carbohydrate & ketones",
  "Organic acids",
  "Fatty acids · ω3/ω6",
  "Fatty acids · mono",
  "Fatty acids · saturated",
  "Micronutrients",
];

export const METABOLITES: MetaboliteDefinition[] = [
  {
    id: "citrate",
    name: "Citric acid",
    shortName: "Citrate",
    category: "Krebs cycle",
    aliases: ["Citric"],
  },
  {
    id: "aconitate",
    name: "cis-Aconitic acid",
    shortName: "Aconitate",
    category: "Krebs cycle",
    aliases: ["Aconitic"],
  },
  {
    id: "isocitrate",
    name: "Isocitric acid",
    shortName: "Isocitrate",
    category: "Krebs cycle",
    aliases: ["Isocitric"],
  },
  {
    id: "alpha-ketoglutarate",
    name: "2-Ketoglutaric acid",
    shortName: "α-Ketoglutarate",
    category: "Krebs cycle",
    aliases: ["2-ketoglutaric", "2-oxoglutarate"],
  },
  {
    id: "succinate",
    name: "Succinic acid",
    shortName: "Succinate",
    category: "Krebs cycle",
    aliases: ["Succinic"],
  },
  {
    id: "fumarate",
    name: "Fumaric acid",
    shortName: "Fumarate",
    category: "Krebs cycle",
    note: "Added to complete the canonical cycle.",
  },
  {
    id: "malate",
    name: "Malic acid",
    shortName: "Malate",
    category: "Krebs cycle",
    note: "Added to complete the canonical cycle.",
  },
  {
    id: "lactate",
    name: "Lactic acid",
    shortName: "Lactate",
    category: "Carbohydrate & ketones",
    aliases: ["Lactic"],
  },
  {
    id: "pyruvate",
    name: "Pyruvic acid",
    shortName: "Pyruvate",
    category: "Carbohydrate & ketones",
    aliases: ["Pyruvic"],
  },
  {
    id: "3-hydroxybutyrate",
    name: "3-Hydroxybutyric acid",
    shortName: "3-Hydroxybutyrate",
    category: "Carbohydrate & ketones",
    aliases: ["3-Hydroxybutyric"],
  },
  {
    id: "acetoacetate",
    name: "Acetoacetic acid",
    shortName: "Acetoacetate",
    category: "Carbohydrate & ketones",
    aliases: ["Acetoacetic"],
  },
  {
    id: "pyroglutamate",
    name: "Pyroglutamic acid",
    category: "Organic acids",
    aliases: ["Pyroglutamic"],
  },
  {
    id: "2-hydroxyisobutyrate",
    name: "2-Hydroxyisobutyric acid",
    category: "Organic acids",
    aliases: ["2-Hydroxyisobutyric"],
  },
  {
    id: "methylsuccinate",
    name: "Methylsuccinic acid",
    category: "Organic acids",
    aliases: ["Methylsuccinic"],
  },
  {
    id: "glycerate",
    name: "Glyceric acid",
    category: "Organic acids",
    aliases: ["Glyceric"],
  },
  {
    id: "3-hydroxyisovalerate",
    name: "3-Hydroxyisovaleric acid",
    category: "Organic acids",
    aliases: ["3-Hydroxyisovaleric"],
  },
  {
    id: "methylmalonate",
    name: "Methylmalonic acid",
    category: "Organic acids",
    aliases: ["Methymalonic", "Methylmalonic"],
  },
  {
    id: "homovanillate",
    name: "Homovanillic acid",
    category: "Organic acids",
    aliases: ["Homovanilic"],
  },
  {
    id: "5-hiaa",
    name: "5-Hydroxyindoleacetic acid",
    shortName: "5-HIAA",
    category: "Organic acids",
  },
  {
    id: "vanillylmandelate",
    name: "Vanillylmandelic acid",
    shortName: "VMA",
    category: "Organic acids",
    aliases: ["Vanillilmandelic"],
  },
  {
    id: "4-hydroxyphenylacetate",
    name: "4-Hydroxyphenylacetic acid",
    category: "Organic acids",
  },
  {
    id: "hippurate",
    name: "Hippuric acid",
    category: "Organic acids",
    aliases: ["Hippuric"],
  },
  {
    id: "glycolate",
    name: "Glycolic acid",
    category: "Organic acids",
    aliases: ["Glycolic"],
  },
  {
    id: "oxalate",
    name: "Oxalic acid",
    category: "Organic acids",
    aliases: ["Oxalic"],
  },
  {
    id: "ethylmalonate",
    name: "Ethylmalonic acid",
    category: "Organic acids",
    aliases: ["Ethylmalonic"],
  },
  {
    id: "4-hydroxyphenylpyruvate",
    name: "4-Hydroxyphenylpyruvic acid",
    category: "Organic acids",
    aliases: ["4-Hydoxyphenylpyruvic", "4-Hydroxyphenylpyruvic"],
  },
  {
    id: "3-hydroxy-3-methylglutarate",
    name: "3-Hydroxy-3-methylglutaric acid",
    shortName: "HMG acid",
    category: "Organic acids",
  },
  {
    id: "alpha-linolenate",
    name: "α-Linolenic (C18:3 ω3)",
    shortName: "ALA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "eicosatrienoate-w3",
    name: "Eicosatrienoic (C20:3 ω3)",
    category: "Fatty acids · ω3/ω6",
    aliases: ["Eicosatreionic"],
  },
  {
    id: "epa",
    name: "Eicosapentaenoic (C20:5 ω3)",
    shortName: "EPA",
    category: "Fatty acids · ω3/ω6",
    aliases: ["Eicosapentanoic"],
  },
  {
    id: "dha",
    name: "Docosahexaenoic (C22:6 ω3)",
    shortName: "DHA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "gamma-linolenate",
    name: "γ-Linolenic (C18:3 ω6)",
    shortName: "GLA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "linoleate",
    name: "Linoleic (C18:2 ω6)",
    shortName: "LA",
    category: "Fatty acids · ω3/ω6",
    aliases: ["Linolenic (C18:2 ω6)"],
    note: "Corrected from “linolenic”; C18:2 ω6 is linoleic acid.",
  },
  {
    id: "arachidonate",
    name: "Arachidonic (C20:4 ω6)",
    shortName: "AA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "dglA",
    name: "Dihomo-γ-linolenic (C20:3 ω6)",
    shortName: "DGLA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "myristoleate",
    name: "Myristoleic (C14:1)",
    category: "Fatty acids · mono",
  },
  {
    id: "cis10-pentadecenoate",
    name: "cis-10-Pentadecenoic (C15:1)",
    category: "Fatty acids · mono",
  },
  {
    id: "palmitoleate",
    name: "Palmitoleic (C16:1 ω7)",
    category: "Fatty acids · mono",
  },
  {
    id: "oleate",
    name: "Oleic (C18:1 ω9 cis)",
    category: "Fatty acids · mono",
  },
  {
    id: "cis11-eicosenoate",
    name: "cis-11-Eicosenoic (C20:1 ω9)",
    category: "Fatty acids · mono",
  },
  {
    id: "erucate",
    name: "Erucic (C22:1 ω9)",
    category: "Fatty acids · mono",
  },
  {
    id: "nervonate",
    name: "Nervonic (C24:1 ω9)",
    category: "Fatty acids · mono",
  },
  {
    id: "laurate",
    name: "Lauric (C12:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "myristate",
    name: "Myristic (C14:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "pentadecanoate",
    name: "Pentadecanoic (C15:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "palmitate",
    name: "Palmitic (C16:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "heptadecanoate",
    name: "Heptadecanoic (C17:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "stearate",
    name: "Stearic (C18:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "arachidate",
    name: "Arachidic (C20:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "behenate",
    name: "Behenic (C22:0)",
    category: "Fatty acids · saturated",
    aliases: ["Behenicc"],
  },
  {
    id: "lignocerate",
    name: "Lignoceric (C24:0)",
    category: "Fatty acids · saturated",
    aliases: ["Lignocericc"],
  },
  {
    id: "vitamin-d-25oh",
    name: "Vitamin D (25-OH)",
    category: "Micronutrients",
    unitHint: "ng/mL or nmol/L",
  },
  {
    id: "5-mthf",
    name: "5-Methyltetrahydrofolate",
    shortName: "5-MTHF",
    category: "Micronutrients",
  },
];

export const EMPTY_MEASUREMENT: Measurement = {
  value: "",
  unit: "",
  low: "",
  high: "",
  doctorLow: "",
  doctorHigh: "",
  notDetected: false,
  detectionState: "measured",
  detectionLimit: "",
};

export function parseLocalizedNumber(value?: string) {
  if (!value?.trim()) return null;
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeDecimal(value?: string) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  return parseLocalizedNumber(trimmed) === null
    ? trimmed
    : trimmed.replace(".", ",");
}

export function normalizeMeasurement(
  measurement?: Partial<Measurement>,
): Measurement {
  const detectionState =
    measurement?.detectionState ??
    (measurement?.notDetected ? "not-detected" : "measured");
  const notDetected = detectionState === "not-detected" || detectionState === "below-detection-limit";
  return {
    value: detectionState !== "measured" ? "" : normalizeDecimal(measurement?.value),
    unit: measurement?.unit?.trim() ?? "",
    low: normalizeDecimal(measurement?.low),
    high: normalizeDecimal(measurement?.high),
    doctorLow: normalizeDecimal(measurement?.doctorLow),
    doctorHigh: normalizeDecimal(measurement?.doctorHigh),
    notDetected,
    detectionState,
    detectionLimit: normalizeDecimal(measurement?.detectionLimit),
  };
}

export function normalizeMeasurementsForStorage(
  measurements?: Record<string, Measurement>,
) {
  return Object.fromEntries(
    Object.entries(measurements ?? {}).map(([id, measurement]) => [
      id,
      normalizeMeasurement(measurement),
    ]),
  );
}

export function measurementValidationIssues(
  measurements?: Record<string, Measurement>,
) {
  const issues: string[] = [];
  const names = new Map(METABOLITES.map((definition) => [definition.id, definition.name]));
  const numericFields = [
    ["value", "result"],
    ["low", "laboratory low"],
    ["high", "laboratory high"],
    ["doctorLow", "doctor target low"],
    ["doctorHigh", "doctor target high"],
    ["detectionLimit", "reported limit"],
  ] as const;

  for (const [id, source] of Object.entries(measurements ?? {})) {
    const measurement = normalizeMeasurement(source);
    const name = names.get(id) ?? id;
    for (const [field, label] of numericFields) {
      const value = measurement[field] ?? "";
      if (value.trim() && parseLocalizedNumber(value) === null) {
        issues.push(`${name}: ${label} must be numeric.`);
      }
    }

    const labLow = parseLocalizedNumber(measurement.low);
    const labHigh = parseLocalizedNumber(measurement.high);
    if (labLow !== null && labHigh !== null && labLow > labHigh) {
      issues.push(`${name}: laboratory low exceeds laboratory high.`);
    }

    const doctorLow = parseLocalizedNumber(measurement.doctorLow);
    const doctorHigh = parseLocalizedNumber(measurement.doctorHigh);
    if (doctorLow !== null && doctorHigh !== null && doctorLow > doctorHigh) {
      issues.push(`${name}: doctor target low exceeds doctor target high.`);
    }
  }

  return issues;
}

export function measurementStatus(
  measurement?: Measurement,
  basis: RangeBasis = "lab",
): MeasurementStatus {
  const state = measurement?.detectionState ?? (measurement?.notDetected ? "not-detected" : "measured");
  if (state !== "measured") return state;
  if (!measurement || measurement.value.trim() === "") return "unmeasured";

  const value = parseLocalizedNumber(measurement.value);
  const low = parseLocalizedNumber(
    basis === "doctor" ? measurement.doctorLow : measurement.low,
  );
  const high = parseLocalizedNumber(
    basis === "doctor" ? measurement.doctorHigh : measurement.high,
  );

  if (value === null) return "unmeasured";
  if (high !== null && value > high) return "high";
  if (low !== null && value < low) return "low";
  if (low !== null || high !== null) {
    return "normal";
  }
  return "unscored";
}

export function enteredMeasurementCount(
  measurements: Record<string, Measurement>,
) {
  return Object.values(measurements).filter(
    (measurement) => !["not-tested", "unmeasured"].includes(measurementStatus(measurement)),
  ).length;
}

export const DETECTION_LABELS: Record<Exclude<DetectionState, "measured">, string> = {
  "not-tested": "Not tested",
  "not-detected": "Not detected",
  "below-detection-limit": "Below detection limit",
  "below-quantification-limit": "Below quantification limit",
  "present-not-quantifiable": "Present, not quantifiable",
  "above-reportable-range": "Above reportable range",
};

export function measurementResultLabel(measurement?: Measurement): string {
  const status = measurementStatus(measurement);
  if (status in DETECTION_LABELS) return DETECTION_LABELS[status as keyof typeof DETECTION_LABELS];
  return measurement?.value?.trim() ? `${measurement.value} ${measurement.unit}`.trim() : "Not measured";
}

export function measuredNumericValue(measurement?: Measurement): number | null {
  return ["high", "low", "normal", "unscored"].includes(measurementStatus(measurement))
    ? parseLocalizedNumber(measurement?.value) : null;
}

export const EVIDENCE_LINKS = {
  tca: "https://reactome.org/content/detail/R-HSA-71403",
  carnitine: "https://reactome.org/content/detail/R-HSA-200425",
  betaOxidation: "https://reactome.org/content/detail/R-HSA-77289",
  organicAcids: "https://pubmed.ncbi.nlm.nih.gov/29543224/",
  pdh: "https://pubmed.ncbi.nlm.nih.gov/15562436/",
  thiamin:
    "https://ods.od.nih.gov/factsheets/Thiamin-HealthProfessional/",
  riboflavin:
    "https://ods.od.nih.gov/factsheets/Riboflavin-HealthProfessional/",
  niacin: "https://ods.od.nih.gov/factsheets/Niacin-HealthProfessional/",
  pantothenate:
    "https://ods.od.nih.gov/factsheets/PantothenicAcid-HealthProfessional/",
  vitaminB12:
    "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/",
  hva: "https://www.mayocliniclabs.com/test-catalog/Overview/9253",
  fiveHiaa:
    "https://www.mayocliniclabs.com/test-catalog/Overview/616090",
  hippurate: "https://pubmed.ncbi.nlm.nih.gov/39746606/",
  dglA: "https://pubmed.ncbi.nlm.nih.gov/39877445/",
  fattyAcids: "https://pubmed.ncbi.nlm.nih.gov/18435934/",
  omega3:
    "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/",
  detectionLimits: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2556583/",
} as const;
