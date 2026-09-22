import { examinationValidationIssues, validSampleDate } from "./examination-validation";
import {
  METABOLITES,
  normalizeMeasurement,
  type DatasetPayload,
  type DetectionState,
  type MetaboliteDefinition,
} from "./metabolism";
import { BLOOD_TESTS, normalizeBloodTest } from "./blood-tests";

export type CsvImportResult = {
  dataset: DatasetPayload;
  importedCount: number;
  skippedCount: number;
  skippedAnalytes: string[];
  restoredContext: boolean;
};

export type CsvColumnField =
  | "metabolite"
  | "value"
  | "unit"
  | "notDetected"
  | "detectionState"
  | "detectionLimit"
  | "labLow"
  | "labHigh"
  | "doctorLow"
  | "doctorHigh";

export type CsvColumnMapping = Partial<Record<CsvColumnField, string | null>>;

export type CsvInspection = {
  headers: string[];
  mapping: CsvColumnMapping;
  signature: string;
};

export const CSV_COLUMN_FIELDS: Array<{ field: CsvColumnField; label: string }> = [
  { field: "metabolite", label: "Metabolite name" },
  { field: "value", label: "Result value" },
  { field: "unit", label: "Unit" },
  { field: "labLow", label: "Laboratory low" },
  { field: "labHigh", label: "Laboratory high" },
  { field: "doctorLow", label: "Doctor target low" },
  { field: "doctorHigh", label: "Doctor target high" },
  { field: "detectionState", label: "Detection state" },
  { field: "detectionLimit", label: "Reported limit" },
  { field: "notDetected", label: "Not detected flag" },
];

function parseRows(text: string, delimiter: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];

    if (character === '"') {
      if (quoted && next === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }

    if (character === delimiter && !quoted) {
      row.push(cell.trim());
      cell = "";
      continue;
    }

    if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += character;
  }

  row.push(cell.trim());
  if (row.some((value) => value !== "")) rows.push(row);
  return rows;
}

function normalizedLabel(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replaceAll("α", "alpha")
    .replaceAll("β", "beta")
    .replaceAll("γ", "gamma")
    .replaceAll("ω", "omega")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function findHeaderIndex(rows: string[][]) {
  return rows.findIndex((row) =>
    row.some((cell) =>
      ["metabolite", "substance", "analyte"].includes(normalizedLabel(cell)),
    ),
  );
}

function rowsWithDetectedDelimiter(text: string) {
  const candidates = [";", ",", "\t"].map((delimiter) => {
    const rows = parseRows(text.replace(/^\uFEFF/, ""), delimiter);
    return {
      delimiter,
      rows,
      headerIndex: findHeaderIndex(rows),
      widestRow: Math.max(0, ...rows.map((row) => row.length)),
    };
  });

  return (
    candidates.find(
      (candidate) =>
        candidate.headerIndex >= 0 &&
        candidate.rows[candidate.headerIndex].length >= 2,
    ) ??
    candidates.sort((left, right) => right.widestRow - left.widestRow)[0]
  );
}

function metaboliteKeys(definition: MetaboliteDefinition) {
  const values = [
    definition.id,
    definition.name,
    definition.shortName,
    ...(definition.aliases ?? []),
  ].filter((value): value is string => Boolean(value));

  return values.flatMap((value) => {
    const normalized = normalizedLabel(value);
    const withoutAcid = normalized.replace(/\bacid\b/g, "").trim();
    return withoutAcid === normalized
      ? [normalized]
      : [normalized, withoutAcid];
  });
}

const METABOLITE_BY_CSV_NAME = new Map(
  METABOLITES.flatMap((definition) =>
    metaboliteKeys(definition).map((key) => [key, definition] as const),
  ),
);

const BLOOD_TEST_BY_CSV_NAME = new Map(
  BLOOD_TESTS.flatMap((definition) => [definition.id, definition.name, definition.shortName]
    .filter((value): value is string => Boolean(value))
    .map((value) => [normalizedLabel(value), definition] as const)),
);

function headerColumn(headers: string[], names: string[]) {
  const normalizedHeaders = headers.map(normalizedLabel);
  return normalizedHeaders.findIndex((header) => names.includes(header));
}

function cellAt(row: string[], index: number) {
  return index >= 0 ? (row[index] ?? "").trim() : "";
}

function headerName(headers: string[], index: number) {
  return index >= 0 ? headers[index] ?? "" : "";
}

function mappedHeaderIndex(headers: string[], savedHeader: string | null | undefined, fallback: number) {
  if (savedHeader === null || savedHeader === "") return -1;
  if (savedHeader === undefined) return fallback;
  const normalized = normalizedLabel(savedHeader);
  const match = headers.findIndex((header) => normalizedLabel(header) === normalized);
  if (match < 0) throw new Error(`The assigned column "${savedHeader}" is missing. Review the column assignments.`);
  return match;
}

function isNotDetected(value: string) {
  const normalized = normalizedLabel(value);
  return [
    "yes",
    "true",
    "nd",
    "n d",
    "not detected",
    "non detect",
    "nondetect",
    "undetected",
    "below detection",
  ].includes(normalized);
}

function csvDetectionState(value: string, notDetected: boolean): DetectionState {
  const normalized = normalizedLabel(value);
  const states: Record<string, DetectionState> = {
    "measured": "measured",
    "not tested": "not-tested",
    "not detected": "not-detected",
    "below detection limit": "below-detection-limit",
    "below quantification limit": "below-quantification-limit",
    "present not quantifiable": "present-not-quantifiable",
    "above reportable range": "above-reportable-range",
  };
  if (!value.trim()) return notDetected ? "not-detected" : "measured";
  const state = Object.hasOwn(states, normalized) ? states[normalized] : undefined;
  if (!state) throw new Error(`Unrecognised result state "${value}". Review the source status and choose a supported detection state before importing.`);
  return state;
}

function isoDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (validSampleDate(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    if (validSampleDate(iso)) return iso;
  }
  throw new Error(`Invalid date "${trimmed}". Use a real day/month/year date (dd/mm/yyyy). ISO YYYY-MM-DD is also accepted for compatibility with older exports.`);
}

function metadataBeforeHeader(rows: string[][], headerIndex: number) {
  return new Map(
    rows
      .slice(0, headerIndex)
      .filter((row) => row[0]?.trim() && row[1]?.trim())
      .map((row) => [normalizedLabel(row[0]), row[1].trim()]),
  );
}

const EXAMINATION_METADATA_COLUMNS = [
  "dataset", "sample date", "laboratory", "notes", "specimen type",
  "laboratory method", "collection type", "collection time", "fasting hours",
  "urine normalisation", "exercise before collection", "recent illness",
  "medication context", "menstrual context", "diet plan", "diet plan start",
  "foods increased", "foods reduced", "supplements", "medication changes",
  "exercise changes", "adherence percent", "significant events", "clinician note",
  "energy score", "sleep score", "digestion score", "mood score",
  "exercise tolerance score", "pain score", "weight kg", "waist cm", "primary goals",
];

function restoreSpreadsheetText(value: string) {
  return /^'[=+@-]/.test(value) ? value.slice(1) : value;
}

function metadataFromTable(headers: string[], rows: string[][]) {
  const normalizedHeaders = headers.map(normalizedLabel);
  return new Map(
    EXAMINATION_METADATA_COLUMNS.flatMap((name) => {
      const index = normalizedHeaders.indexOf(name);
      if (index < 0) return [];
      const value = rows.map((row) => cellAt(row, index)).find(Boolean);
      return value ? [[name, restoreSpreadsheetText(value)] as const] : [];
    }),
  );
}

function assertSingleExamination(headers: string[], rows: string[][]) {
  const normalizedHeaders = headers.map(normalizedLabel);
  const datasetIndex = normalizedHeaders.indexOf("dataset");
  const dateIndex = normalizedHeaders.indexOf("sample date");
  if (datasetIndex < 0 && dateIndex < 0) return;
  const examinations = new Set(
    rows
      .map((row) => {
        const name = datasetIndex >= 0
          ? restoreSpreadsheetText(cellAt(row, datasetIndex)).normalize("NFC").trim()
          : "";
        const date = dateIndex >= 0
          ? isoDate(restoreSpreadsheetText(cellAt(row, dateIndex))) || normalizedLabel(cellAt(row, dateIndex))
          : "";
        return name || date ? JSON.stringify([name, date]) : "";
      })
      .filter(Boolean),
  );
  if (examinations.size > 1) {
    throw new Error(
      "This CSV contains multiple examinations. Import an individual examination export; complete timeline files cannot be merged into one examination.",
    );
  }
}

export function inspectDatasetCsv(csvText: string): CsvInspection {
  if (!csvText.trim()) throw new Error("The selected CSV file is empty.");
  const detected = rowsWithDetectedDelimiter(csvText);
  if (detected.headerIndex < 0) {
    throw new Error("The CSV needs a Metabolite column and at least one result column.");
  }
  const headers = detected.rows[detected.headerIndex];
  assertSingleExamination(headers, detected.rows.slice(detected.headerIndex + 1));
  const indices = detectedColumns(headers);
  return {
    headers,
    mapping: Object.fromEntries(
      Object.entries(indices)
        .filter(([, index]) => index >= 0)
        .map(([field, index]) => [field, headerName(headers, index)]),
    ) as CsvColumnMapping,
    signature: headers.map(normalizedLabel).join("|"),
  };
}

function detectedColumns(headers: string[]) {
  return {
    metabolite: headerColumn(headers, ["metabolite", "substance", "analyte"]),
    value: headerColumn(headers, ["value", "result"]),
    unit: headerColumn(headers, ["unit", "units"]),
    notDetected: headerColumn(headers, ["not detected", "non detect", "nd"]),
    detectionState: headerColumn(headers, ["result state", "detection state"]),
    detectionLimit: headerColumn(headers, ["reported limit", "detection limit", "quantification limit"]),
    labLow: headerColumn(headers, ["lab low", "reference low", "reference range low", "low"]),
    labHigh: headerColumn(headers, ["lab high", "reference high", "reference range high", "high"]),
    doctorLow: headerColumn(headers, ["doctor low", "doctor target low", "recommended low"]),
    doctorHigh: headerColumn(headers, ["doctor high", "doctor target high", "recommended high"]),
  };
}

export function importDatasetCsv(
  csvText: string,
  fileName = "Imported dataset.csv",
  savedMapping?: CsvColumnMapping,
): CsvImportResult {
  if (!csvText.trim()) throw new Error("The selected CSV file is empty.");

  const detected = rowsWithDetectedDelimiter(csvText);
  const headerIndex = detected.headerIndex;
  if (headerIndex < 0) {
    throw new Error(
      "The CSV needs a Metabolite column and at least one result column.",
    );
  }

  const headers = detected.rows[headerIndex];
  const dataRows = detected.rows.slice(headerIndex + 1);
  assertSingleExamination(headers, dataRows);
  const detectedColumnsForFile = detectedColumns(headers);
  const columns = Object.fromEntries(
    Object.entries(detectedColumnsForFile).map(([field, fallback]) => [
      field,
      mappedHeaderIndex(headers, savedMapping?.[field as CsvColumnField], fallback),
    ]),
  ) as Record<CsvColumnField, number>;

  if (columns.metabolite < 0) throw new Error("Assign a metabolite name column before importing.");

  if (
    [
      columns.value,
      columns.notDetected,
      columns.detectionState,
      columns.detectionLimit,
      columns.labLow,
      columns.labHigh,
      columns.doctorLow,
      columns.doctorHigh,
    ].every((index) => index < 0)
  ) {
    throw new Error(
      "No result, range, doctor-target or not-detected columns were found.",
    );
  }

  const measurements: DatasetPayload["measurements"] = {};
  const bloodTests: NonNullable<DatasetPayload["bloodTests"]> = {};
  const bloodColumns = {
    id: headerColumn(headers, ["blood test id"]),
    name: headerColumn(headers, ["blood test", "blood examination"]),
    value: headerColumn(headers, ["blood value"]),
    unit: headerColumn(headers, ["blood unit"]),
    referenceRange: headerColumn(headers, ["blood reference"]),
    specimen: headerColumn(headers, ["blood specimen"]),
    method: headerColumn(headers, ["blood method"]),
    note: headerColumn(headers, ["blood note"]),
    collectedAt: headerColumn(headers, ["blood collection date and time"]),
    report: headerColumn(headers, ["blood report"]),
  };
  let bloodTestCollectedAt = "";
  let bloodTestReport = "";
  let importedCount = 0;
  let skippedCount = 0;
  const skippedAnalytes: string[] = [];
  const skippedAnalyteKeys = new Set<string>();
  const duplicateMetabolites = new Set<string>();

  for (const row of dataRows) {
    const sourceName = cellAt(row, columns.metabolite);
    if (!sourceName) {
      const bloodSource = cellAt(row, bloodColumns.id) || cellAt(row, bloodColumns.name);
      if (!bloodSource) continue;
      const definition = BLOOD_TEST_BY_CSV_NAME.get(normalizedLabel(bloodSource));
      if (!definition) {
        skippedCount += 1;
        skippedAnalytes.push(restoreSpreadsheetText(bloodSource));
        continue;
      }
      bloodTests[definition.id] = normalizeBloodTest({
        value: cellAt(row, bloodColumns.value),
        unit: cellAt(row, bloodColumns.unit),
        referenceRange: cellAt(row, bloodColumns.referenceRange),
        specimen: cellAt(row, bloodColumns.specimen),
        method: cellAt(row, bloodColumns.method),
        note: cellAt(row, bloodColumns.note),
      });
      bloodTestCollectedAt ||= cellAt(row, bloodColumns.collectedAt);
      bloodTestReport ||= cellAt(row, bloodColumns.report);
      importedCount += 1;
      continue;
    }
    const normalizedName = normalizedLabel(sourceName);
    const definition =
      METABOLITE_BY_CSV_NAME.get(normalizedName) ??
      METABOLITE_BY_CSV_NAME.get(
        normalizedName.replace(/\bacid\b/g, "").trim(),
      );
    if (!definition) {
      skippedCount += 1;
      if (!skippedAnalyteKeys.has(normalizedName)) {
        skippedAnalyteKeys.add(normalizedName);
        skippedAnalytes.push(restoreSpreadsheetText(sourceName));
      }
      continue;
    }

    const rawValue = cellAt(row, columns.value);
    const notDetected =
      isNotDetected(cellAt(row, columns.notDetected)) ||
      isNotDetected(rawValue);
    const detectionState = csvDetectionState(
      cellAt(row, columns.detectionState),
      notDetected,
    );
    if (
      detectionState === "not-tested" &&
      !rawValue &&
      !cellAt(row, columns.unit) &&
      !cellAt(row, columns.detectionLimit) &&
      !cellAt(row, columns.labLow) &&
      !cellAt(row, columns.labHigh) &&
      !cellAt(row, columns.doctorLow) &&
      !cellAt(row, columns.doctorHigh)
    ) {
      continue;
    }
    const measurement = normalizeMeasurement({
      value: detectionState === "measured" ? rawValue : "",
      unit: cellAt(row, columns.unit),
      low: cellAt(row, columns.labLow),
      high: cellAt(row, columns.labHigh),
      doctorLow: cellAt(row, columns.doctorLow),
      doctorHigh: cellAt(row, columns.doctorHigh),
      notDetected,
      detectionState,
      detectionLimit: cellAt(row, columns.detectionLimit),
    });

    if (
      measurement.detectionState === "measured" &&
      !measurement.value &&
      !measurement.unit &&
      !measurement.low &&
      !measurement.high &&
      !measurement.doctorLow &&
      !measurement.doctorHigh
    ) {
      continue;
    }

    if (Object.hasOwn(measurements, definition.id)) {
      duplicateMetabolites.add(definition.name);
      continue;
    }
    measurements[definition.id] = measurement;
    importedCount += 1;
  }

  if (duplicateMetabolites.size) {
    throw new Error(
      `Duplicate metabolite rows were found: ${[...duplicateMetabolites].join(", ")}. Keep one row per metabolite and import the file again.`,
    );
  }

  if (!importedCount) {
    throw new Error(
      "No recognised MitoTrace metabolite results were found in this CSV.",
    );
  }

  const metadata = new Map([
    ...metadataFromTable(headers, dataRows),
    ...metadataBeforeHeader(detected.rows, headerIndex),
  ]);
  const fallbackName = fileName.replace(/\.csv$/i, "").trim();
  const result = {
    dataset: {
      name: metadata.get("dataset") || fallbackName || "Imported dataset",
      sampleDate: isoDate(metadata.get("sample date") ?? ""),
      labName: metadata.get("laboratory") ?? "",
      notes: metadata.get("notes") ?? "",
      sampleContext: {
        specimenType: metadata.get("specimen type") ?? "",
        laboratoryMethod: metadata.get("laboratory method") ?? "",
        collectionKind: metadata.get("collection type") ?? "",
        collectionTime: metadata.get("collection time") ?? "",
        fastingHours: metadata.get("fasting hours") ?? "",
        urineNormalization: metadata.get("urine normalisation") ?? "",
        exercise: metadata.get("exercise before collection") ?? "",
        recentIllness: metadata.get("recent illness") ?? "",
        medicationContext: metadata.get("medication context") ?? "",
        menstrualContext: metadata.get("menstrual context") ?? "",
      },
      intervention: {
        planName: metadata.get("diet plan") ?? "",
        startDate: isoDate(metadata.get("diet plan start") ?? ""),
        foodsIncreased: metadata.get("foods increased") ?? "",
        foodsReduced: metadata.get("foods reduced") ?? "",
        supplements: metadata.get("supplements") ?? "",
        medicationChanges: metadata.get("medication changes") ?? "",
        exerciseChanges: metadata.get("exercise changes") ?? "",
        adherence: metadata.get("adherence percent") ?? "",
        significantEvents: metadata.get("significant events") ?? "",
        clinicianNote: metadata.get("clinician note") ?? "",
      },
      outcomes: {
        energy: metadata.get("energy score") ?? "",
        sleep: metadata.get("sleep score") ?? "",
        digestion: metadata.get("digestion score") ?? "",
        mood: metadata.get("mood score") ?? "",
        exerciseTolerance: metadata.get("exercise tolerance score") ?? "",
        pain: metadata.get("pain score") ?? "",
        weightKg: metadata.get("weight kg") ?? "",
        waistCm: metadata.get("waist cm") ?? "",
        primaryGoals: metadata.get("primary goals") ?? "",
      },
      bloodTestCollectedAt,
      bloodTestReport,
      bloodTests,
      measurements,
    },
    importedCount,
    skippedCount,
    skippedAnalytes,
    restoredContext: metadata.size > 0,
  };
  const issues = examinationValidationIssues(result.dataset);
  if (issues.length) throw new Error(`Correct the CSV examination fields. ${issues.join(" ")}`);
  return result;
}
