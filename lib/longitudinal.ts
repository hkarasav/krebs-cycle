import {
  METABOLITES,
  measurementStatus,
  normalizeDecimal,
  parseLocalizedNumber,
  type DatasetPayload,
  type InterventionContext,
  type PatientOutcomes,
  type RangeBasis,
  type SampleContext,
} from "./metabolism";

export const EMPTY_SAMPLE_CONTEXT: SampleContext = {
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

export const EMPTY_INTERVENTION: InterventionContext = {
  planName: "",
  startDate: "",
  foodsIncreased: "",
  foodsReduced: "",
  supplements: "",
  medicationChanges: "",
  exerciseChanges: "",
  adherence: "",
  significantEvents: "",
  clinicianNote: "",
};

export const EMPTY_OUTCOMES: PatientOutcomes = {
  energy: "",
  sleep: "",
  digestion: "",
  mood: "",
  exerciseTolerance: "",
  pain: "",
  weightKg: "",
  waistCm: "",
  primaryGoals: "",
};

export function normalizeLongitudinalDataset(dataset: DatasetPayload): DatasetPayload {
  return {
    ...dataset,
    sampleContext: { ...EMPTY_SAMPLE_CONTEXT, ...(dataset.sampleContext ?? {}) },
    intervention: { ...EMPTY_INTERVENTION, ...(dataset.intervention ?? {}) },
    outcomes: {
      ...EMPTY_OUTCOMES,
      ...(dataset.outcomes ?? {}),
      weightKg: normalizeDecimal(dataset.outcomes?.weightKg),
      waistCm: normalizeDecimal(dataset.outcomes?.waistCm),
    },
  };
}

export function sortedDatasets(datasets: DatasetPayload[]) {
  return [...datasets].sort((a, b) =>
    (a.sampleDate || a.createdAt || "").localeCompare(
      b.sampleDate || b.createdAt || "",
    ),
  );
}

export function comparisonQuality(
  earlier?: DatasetPayload,
  later?: DatasetPayload,
) {
  if (!earlier || !later) {
    return {
      level: "insufficient" as const,
      label: "Choose two examinations",
      reasons: ["Two saved timepoints are required."],
      score: 0,
    };
  }

  const a = normalizeLongitudinalDataset(earlier);
  const b = normalizeLongitudinalDataset(later);
  const reasons: string[] = [];
  let score = 100;
  const compare = (
    left: string | undefined,
    right: string | undefined,
    message: string,
    penalty: number,
  ) => {
    if (!left || !right) {
      score -= Math.round(penalty / 2);
      reasons.push(`${message} was not fully recorded.`);
    } else if (left.trim().toLowerCase() !== right.trim().toLowerCase()) {
      score -= penalty;
      reasons.push(`${message} changed between examinations.`);
    }
  };

  compare(a.labName, b.labName, "Laboratory", 18);
  compare(
    a.sampleContext?.specimenType,
    b.sampleContext?.specimenType,
    "Specimen type",
    22,
  );
  compare(
    a.sampleContext?.laboratoryMethod,
    b.sampleContext?.laboratoryMethod,
    "Laboratory method",
    22,
  );
  compare(
    a.sampleContext?.collectionKind,
    b.sampleContext?.collectionKind,
    "Collection type",
    12,
  );
  compare(
    a.sampleContext?.urineNormalization,
    b.sampleContext?.urineNormalization,
    "Urine normalisation",
    14,
  );
  if (a.sampleContext?.recentIllness || b.sampleContext?.recentIllness) {
    score -= 8;
    reasons.push("A recent illness was recorded at one or both timepoints.");
  }

  const level = score >= 80 ? "high" : score >= 55 ? "caution" : "limited";
  return {
    level,
    score: Math.max(score, 0),
    label:
      level === "high"
        ? "Highly comparable"
        : level === "caution"
          ? "Comparable with cautions"
          : "Not directly comparable",
    reasons: reasons.length ? reasons : ["The recorded collection conditions match."],
  };
}

export type MetaboliteChange = {
  id: string;
  name: string;
  earlierValue: number;
  laterValue: number;
  unit: string;
  delta: number;
  percent: number | null;
  earlierStatus: string;
  laterStatus: string;
  classification: "improved" | "new" | "persistent" | "changed";
};

export function metaboliteChanges(
  earlier?: DatasetPayload,
  later?: DatasetPayload,
  rangeBasis: RangeBasis = "lab",
) {
  if (!earlier || !later) return [] as MetaboliteChange[];
  return METABOLITES.flatMap((definition) => {
    const a = earlier.measurements[definition.id];
    const b = later.measurements[definition.id];
    const earlierValue = parseLocalizedNumber(a?.value);
    const laterValue = parseLocalizedNumber(b?.value);
    if (earlierValue === null || laterValue === null) return [];
    if ((a.unit || "").trim().toLowerCase() !== (b.unit || "").trim().toLowerCase()) {
      return [];
    }
    const earlierStatus = measurementStatus(a, rangeBasis);
    const laterStatus = measurementStatus(b, rangeBasis);
    const wasOutside = earlierStatus === "high" || earlierStatus === "low";
    const isOutside = laterStatus === "high" || laterStatus === "low";
    const classification =
      wasOutside && !isOutside
        ? "improved"
        : !wasOutside && isOutside
          ? "new"
          : wasOutside && isOutside
            ? "persistent"
            : "changed";
    return [
      {
        id: definition.id,
        name: definition.shortName ?? definition.name,
        earlierValue,
        laterValue,
        unit: b.unit,
        delta: laterValue - earlierValue,
        percent: earlierValue === 0 ? null : ((laterValue - earlierValue) / Math.abs(earlierValue)) * 100,
        earlierStatus,
        laterStatus,
        classification,
      },
    ];
  }).sort((a, b) => Math.abs(b.percent ?? 0) - Math.abs(a.percent ?? 0));
}

export function outcomeAverage(outcomes?: Partial<PatientOutcomes>) {
  const values = [
    outcomes?.energy,
    outcomes?.sleep,
    outcomes?.digestion,
    outcomes?.mood,
    outcomes?.exerciseTolerance,
    outcomes?.pain ? String(11 - Number(outcomes.pain)) : "",
  ]
    .map((value) => parseLocalizedNumber(value))
    .filter((value): value is number => value !== null);
  return values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : null;
}

export function displayNumber(value: number, digits = 1) {
  return new Intl.NumberFormat("el-GR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}
