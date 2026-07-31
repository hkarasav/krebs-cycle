import {
  METABOLITES,
  normalizeMeasurement,
  type DatasetPayload,
  type MetaboliteDefinition,
} from "./metabolism";

export type CsvImportResult = {
  dataset: DatasetPayload;
  importedCount: number;
  skippedCount: number;
};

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
    ["metabolite", "substance", "analyte"].includes(
      normalizedLabel(row[0] ?? ""),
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

function headerColumn(headers: string[], names: string[]) {
  const normalizedHeaders = headers.map(normalizedLabel);
  return normalizedHeaders.findIndex((header) => names.includes(header));
}

function cellAt(row: string[], index: number) {
  return index >= 0 ? (row[index] ?? "").trim() : "";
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

function isoDate(value: string) {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const match = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!match) return "";
  const [, day, month, year] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function metadataBeforeHeader(rows: string[][], headerIndex: number) {
  return new Map(
    rows
      .slice(0, headerIndex)
      .filter((row) => row[0]?.trim() && row[1]?.trim())
      .map((row) => [normalizedLabel(row[0]), row[1].trim()]),
  );
}

export function importDatasetCsv(
  csvText: string,
  fileName = "Imported dataset.csv",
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
  const columns = {
    metabolite: 0,
    value: headerColumn(headers, ["value", "result"]),
    unit: headerColumn(headers, ["unit", "units"]),
    notDetected: headerColumn(headers, [
      "not detected",
      "non detect",
      "nd",
    ]),
    labLow: headerColumn(headers, [
      "lab low",
      "reference low",
      "reference range low",
      "low",
    ]),
    labHigh: headerColumn(headers, [
      "lab high",
      "reference high",
      "reference range high",
      "high",
    ]),
    doctorLow: headerColumn(headers, [
      "doctor low",
      "doctor target low",
      "recommended low",
    ]),
    doctorHigh: headerColumn(headers, [
      "doctor high",
      "doctor target high",
      "recommended high",
    ]),
  };

  if (
    [
      columns.value,
      columns.notDetected,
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
  let importedCount = 0;
  let skippedCount = 0;

  for (const row of detected.rows.slice(headerIndex + 1)) {
    const sourceName = cellAt(row, columns.metabolite);
    if (!sourceName) continue;
    const normalizedName = normalizedLabel(sourceName);
    const definition =
      METABOLITE_BY_CSV_NAME.get(normalizedName) ??
      METABOLITE_BY_CSV_NAME.get(
        normalizedName.replace(/\bacid\b/g, "").trim(),
      );
    if (!definition) {
      skippedCount += 1;
      continue;
    }

    const rawValue = cellAt(row, columns.value);
    const notDetected =
      isNotDetected(cellAt(row, columns.notDetected)) ||
      isNotDetected(rawValue);
    const measurement = normalizeMeasurement({
      value: notDetected ? "" : rawValue,
      unit: cellAt(row, columns.unit),
      low: cellAt(row, columns.labLow),
      high: cellAt(row, columns.labHigh),
      doctorLow: cellAt(row, columns.doctorLow),
      doctorHigh: cellAt(row, columns.doctorHigh),
      notDetected,
    });

    if (
      !measurement.notDetected &&
      !measurement.value &&
      !measurement.unit &&
      !measurement.low &&
      !measurement.high &&
      !measurement.doctorLow &&
      !measurement.doctorHigh
    ) {
      continue;
    }

    measurements[definition.id] = measurement;
    importedCount += 1;
  }

  if (!importedCount) {
    throw new Error(
      "No recognised MitoTrace metabolite results were found in this CSV.",
    );
  }

  const metadata = metadataBeforeHeader(detected.rows, headerIndex);
  const fallbackName = fileName.replace(/\.csv$/i, "").trim();
  return {
    dataset: {
      name: metadata.get("dataset") || fallbackName || "Imported dataset",
      sampleDate: isoDate(metadata.get("sample date") ?? ""),
      labName: metadata.get("laboratory") ?? "",
      notes: metadata.get("notes") ?? "",
      measurements,
    },
    importedCount,
    skippedCount,
  };
}
