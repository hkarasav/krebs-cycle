import {
  METABOLITES,
  measurementStatus,
  measuredNumericValue,
  normalizeDecimal,
  parseLocalizedNumber,
  type DatasetPayload,
  type InterventionContext,
  type PatientOutcomes,
  type RangeBasis,
  type SampleContext,
} from "./metabolism";
import { outcomeValue, validSampleDate } from "./examination-validation";
import { measurementContext } from './measurement-context';
import { migrateLegacyBloodPanel, normalizeBloodTests } from "./blood-tests";

export function sameExamination(a?: DatasetPayload, b?: DatasetPayload) {
  return Boolean(a && b && (a === b || (a.id && b.id && a.id === b.id)));
}

export function historyContextIssues(a: DatasetPayload, b: DatasetPayload, metaboliteId?: string): string[] {
  if (metaboliteId) {
    a = { ...a, sampleContext: measurementContext(a, metaboliteId).context };
    b = { ...b, sampleContext: measurementContext(b, metaboliteId).context };
  }
  const urine = `${a.sampleContext?.specimenType} ${b.sampleContext?.specimenType}`.toLowerCase().includes("urine") || Boolean(a.sampleContext?.urineNormalization || b.sampleContext?.urineNormalization);
  const keys = ["specimenType", "laboratoryMethod", ...(urine ? ["urineNormalization" as const] : [])] as const;
  return keys.flatMap((key) => {
    const left = a.sampleContext?.[key]?.trim().toLowerCase();
    const right = b.sampleContext?.[key]?.trim().toLowerCase();
    return !left || !right || left !== right ? [key] : [];
  });
}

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
  const migrated = migrateLegacyBloodPanel(dataset);
  return {
    ...migrated,
    sampleContext: { ...EMPTY_SAMPLE_CONTEXT, ...(migrated.sampleContext ?? {}) },
    intervention: { ...EMPTY_INTERVENTION, ...(migrated.intervention ?? {}) },
    outcomes: {
      ...EMPTY_OUTCOMES,
      ...(migrated.outcomes ?? {}),
      weightKg: normalizeDecimal(migrated.outcomes?.weightKg),
      waistCm: normalizeDecimal(migrated.outcomes?.waistCm),
    },
    bloodTestCollectedAt: migrated.bloodTestCollectedAt?.trim() ?? "",
    bloodTestReport: migrated.bloodTestReport?.trim() ?? "",
    bloodTests: normalizeBloodTests(migrated.bloodTests),
  };
}

export function sortedDatasets(datasets: DatasetPayload[]) {
  return [...datasets].sort((a, b) =>
    (validSampleDate(a.sampleDate) ? a.sampleDate : "9999-99-99").localeCompare(
      validSampleDate(b.sampleDate) ? b.sampleDate : "9999-99-99",
    ),
  );
}

export function comparisonQuality(
  earlier?: DatasetPayload,
  later?: DatasetPayload,
) {
  if (!earlier || !later || sameExamination(earlier, later)) {
    return {
      level: "insufficient" as const,
      label: "Choose two different examinations",
      reasons: ["Two distinct saved examinations are required; a record cannot demonstrate repetition by comparison with itself."],
      score: 0,
      completenessScore: 0,
      matchScore: null,
      recordedValueCount: 0,
      comparedFieldCount: 0,
      totalFieldCount: 0,
    };
  }

  const a = normalizeLongitudinalDataset(earlier);
  const b = normalizeLongitudinalDataset(later);
  const reasons: string[] = [];
  const normalizeText = (value?: string) => value?.trim().toLocaleLowerCase() ?? "";
  const specimenText = `${a.sampleContext?.specimenType ?? ""} ${b.sampleContext?.specimenType ?? ""}`.toLocaleLowerCase();
  const includeUrineNormalization =
    specimenText.includes("urine") ||
    Boolean(a.sampleContext?.urineNormalization || b.sampleContext?.urineNormalization);
  const includeMenstrualContext = Boolean(
    a.sampleContext?.menstrualContext || b.sampleContext?.menstrualContext,
  );
  const fields = [
    { label: "Laboratory", left: a.labName, right: b.labName },
    { label: "Specimen type", left: a.sampleContext?.specimenType, right: b.sampleContext?.specimenType },
    { label: "Laboratory method", left: a.sampleContext?.laboratoryMethod, right: b.sampleContext?.laboratoryMethod },
    { label: "Collection type", left: a.sampleContext?.collectionKind, right: b.sampleContext?.collectionKind },
    { label: "Collection time", left: a.sampleContext?.collectionTime, right: b.sampleContext?.collectionTime },
    { label: "Fasting duration", left: a.sampleContext?.fastingHours, right: b.sampleContext?.fastingHours },
    ...(includeUrineNormalization
      ? [{ label: "Urine normalisation", left: a.sampleContext?.urineNormalization, right: b.sampleContext?.urineNormalization }]
      : []),
    { label: "Exercise before collection", left: a.sampleContext?.exercise, right: b.sampleContext?.exercise },
    { label: "Recent illness, stress or poor sleep", left: a.sampleContext?.recentIllness, right: b.sampleContext?.recentIllness },
    { label: "Medication context", left: a.sampleContext?.medicationContext, right: b.sampleContext?.medicationContext },
    ...(includeMenstrualContext
      ? [{ label: "Menstrual-cycle context", left: a.sampleContext?.menstrualContext, right: b.sampleContext?.menstrualContext }]
      : []),
  ];
  let recordedSides = 0;
  let comparedFieldCount = 0;
  let matchedFieldCount = 0;
  let criticalMismatch = false;

  for (const field of fields) {
    const left = normalizeText(field.left);
    const right = normalizeText(field.right);
    if (left) recordedSides += 1;
    if (right) recordedSides += 1;
    if (!left || !right) {
      reasons.push(`${field.label} was not fully recorded.`);
      continue;
    }
    comparedFieldCount += 1;
    if (left === right) {
      matchedFieldCount += 1;
    } else {
      reasons.push(`${field.label} changed between examinations.`);
      if (["Specimen type", "Laboratory method", "Urine normalisation"].includes(field.label)) {
        criticalMismatch = true;
      }
    }
  }

  const totalFieldCount = fields.length;
  const completenessScore = Math.round(
    (recordedSides / (totalFieldCount * 2)) * 100,
  );
  const matchScore = comparedFieldCount
    ? Math.round((matchedFieldCount / comparedFieldCount) * 100)
    : null;
  // The headline score is deliberately conservative: missing context cannot be
  // offset by a small number of matching fields.
  const score = matchScore === null ? 0 : Math.min(completenessScore, matchScore, criticalMismatch ? 54 : 100);
  const level =
    completenessScore < 30 || matchScore === null
      ? "insufficient"
      : score >= 80
      ? "high"
      : score >= 55
        ? "caution"
        : "limited";
  return {
    level,
    score: Math.max(score, 0),
    completenessScore,
    matchScore,
    recordedValueCount: recordedSides,
    comparedFieldCount,
    totalFieldCount,
    label:
      criticalMismatch
        ? "Review specimen, method or normalisation differences"
        : level === "high"
        ? "Recorded context closely matches"
        : level === "caution"
          ? "Review context differences"
          : level === "limited"
            ? "Limited recorded comparability"
            : "Too little context recorded",
    reasons: reasons.length
      ? reasons
      : ["All applicable recorded collection details match."],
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
  classification: "improved" | "new" | "persistent" | "changed" | "range-needed";
};

export type RecordedMetaboliteComparison = Omit<MetaboliteChange, "classification"> & {
  classification: MetaboliteChange["classification"] | "not-comparable";
  comparable: boolean;
  contextIssues: string[];
};

export function recordedMetaboliteComparisons(
  earlier?: DatasetPayload,
  later?: DatasetPayload,
  rangeBasis: RangeBasis = "lab",
) {
  if (!earlier || !later || sameExamination(earlier, later)) return [] as RecordedMetaboliteComparison[];
  return METABOLITES.flatMap((definition) => {
    const a = earlier.measurements[definition.id];
    const b = later.measurements[definition.id];
    const earlierValue = measuredNumericValue(a);
    const laterValue = measuredNumericValue(b);
    if (earlierValue === null || laterValue === null) return [];
    if (!a.unit?.trim() || !b.unit?.trim() || a.unit.trim().toLowerCase() !== b.unit.trim().toLowerCase()) return [];
    const contextIssues = historyContextIssues(earlier, later, definition.id);
    const earlierStatus = measurementStatus(a, rangeBasis);
    const laterStatus = measurementStatus(b, rangeBasis);
    const wasOutside = earlierStatus === "high" || earlierStatus === "low";
    const isOutside = laterStatus === "high" || laterStatus === "low";
    const rangeKeys = rangeBasis === "doctor" ? ["doctorLow", "doctorHigh"] as const : ["low", "high"] as const;
    const rangesMatch = rangeKeys.every(key => parseLocalizedNumber(a[key]) === parseLocalizedNumber(b[key]));
    const classification: RecordedMetaboliteComparison["classification"] = contextIssues.length
      ? "not-comparable"
      : !rangesMatch || earlierStatus === "unscored" || laterStatus === "unscored"
        ? "range-needed"
        : wasOutside && laterStatus === "normal"
          ? "improved"
          : earlierStatus === "normal" && isOutside
            ? "new"
            : wasOutside && isOutside
              ? "persistent"
              : "changed";
    return [{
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
      comparable: !contextIssues.length,
      contextIssues,
    }];
  }).sort((a, b) => Math.abs(b.percent ?? 0) - Math.abs(a.percent ?? 0));
}

export function metaboliteChanges(
  earlier?: DatasetPayload,
  later?: DatasetPayload,
  rangeBasis: RangeBasis = "lab",
) {
  return recordedMetaboliteComparisons(earlier, later, rangeBasis)
    .filter((item) => item.comparable)
    .map(({ comparable: _comparable, contextIssues: _contextIssues, ...item }) => item as MetaboliteChange);
}

export function outcomeAverage(outcomes?: Partial<PatientOutcomes>) {
  const values = outcomeScoreValues(outcomes).map((item) => item.score);
  return values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : null;
}

const OUTCOME_SCORE_FIELDS = [
  { key: "energy", label: "Energy" },
  { key: "sleep", label: "Sleep" },
  { key: "digestion", label: "Digestion" },
  { key: "mood", label: "Mood" },
  { key: "exerciseTolerance", label: "Exercise tolerance" },
  { key: "pain", label: "Pain or headaches", invert: true },
] as const;

function outcomeScoreValues(outcomes?: Partial<PatientOutcomes>) {
  return OUTCOME_SCORE_FIELDS.flatMap((definition) => {
    const value = outcomeValue(definition.key, outcomes?.[definition.key]);
    if (value === null) return [];
    return [{
      key: definition.key,
      label: definition.label,
      score: "invert" in definition && definition.invert ? 11 - value : value,
    }];
  });
}

export function comparableOutcomeChange(
  earlier?: Partial<PatientOutcomes>,
  later?: Partial<PatientOutcomes>,
) {
  const earlierValues = new Map(
    outcomeScoreValues(earlier).map((item) => [item.key, item]),
  );
  const shared = outcomeScoreValues(later).flatMap((laterItem) => {
    const earlierItem = earlierValues.get(laterItem.key);
    return earlierItem ? [{ earlier: earlierItem, later: laterItem }] : [];
  });
  if (!shared.length) return null;

  const earlierAverage =
    shared.reduce((total, item) => total + item.earlier.score, 0) / shared.length;
  const laterAverage =
    shared.reduce((total, item) => total + item.later.score, 0) / shared.length;
  return {
    earlierAverage,
    laterAverage,
    delta: laterAverage - earlierAverage,
    domains: shared.map((item) => item.later.label),
  };
}

export function displayNumber(value: number, digits = 1) {
  return new Intl.NumberFormat("el-GR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}
