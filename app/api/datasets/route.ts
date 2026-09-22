import { ensureDatasetSchema, ensureRevisionSchema, getD1 } from "../../../db";
import {
  measurementValidationIssues,
  normalizeMeasurementsForStorage,
  type DatasetPayload,
  type Measurement,
} from "../../../lib/metabolism";
import { normalizeLongitudinalDataset } from "../../../lib/longitudinal";
import { examinationValidationIssues } from "../../../lib/examination-validation";
import { datasetNameKey, DUPLICATE_DATASET_NAME } from "../../../lib/dataset-names";
import { normalizeBloodTests } from "../../../lib/blood-tests";

type DatasetRow = {
  id: string;
  name: string;
  sample_date: string;
  lab_name: string;
  notes: string;
  measurements_json: string;
  metadata_json: string;
  created_at: string;
  updated_at: string;
  revision_count?: number;
};

function ownerForRequest(request: Request) {
  const email = request.headers.get("oai-authenticated-user-email");
  if (email) return email.toLowerCase();

  const hostname = new URL(request.url).hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "local-preview";
  }
  return null;
}

function boundedInteger(
  value: string | null,
  fallback: number,
  maximum: number,
) {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return fallback;
  return Math.min(parsed, maximum);
}

function toDataset(row: DatasetRow): DatasetPayload {
  let measurements: Record<string, Measurement> = {};
  try {
    measurements = normalizeMeasurementsForStorage(
      JSON.parse(row.measurements_json) as Record<string, Measurement>,
    );
  } catch {
    measurements = {};
  }

  let metadata: Pick<DatasetPayload, "sampleContext" | "intervention" | "outcomes" | "bloodTestCollectedAt" | "bloodTestReport" | "bloodTests"> = {};
  try {
    metadata = JSON.parse(row.metadata_json || "{}") as typeof metadata;
  } catch {
    metadata = {};
  }

  return normalizeLongitudinalDataset({
    id: row.id,
    name: row.name,
    sampleDate: row.sample_date,
    labName: row.lab_name,
    notes: row.notes,
    measurements,
    ...metadata,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    revisionCount: row.revision_count ?? 0,
  });
}

function validatePayload(payload: Partial<DatasetPayload>) {
  const issues = examinationValidationIssues(payload);
  if (issues.length) return { error: issues.join(" ") } as const;
  const name = payload.name?.trim() ?? "";
  if (!name) return { error: "Give this dataset a name." } as const;
  if (name.length > 120) {
    return { error: "Dataset names must be 120 characters or fewer." } as const;
  }

  const rawMeasurements =
    payload.measurements && typeof payload.measurements === "object"
      ? payload.measurements
      : {};
  const measurements = normalizeMeasurementsForStorage(rawMeasurements);
  const measurementIssues = measurementValidationIssues(measurements);
  if (measurementIssues.length) {
    return {
      error: `Correct invalid measurement fields before saving. ${measurementIssues.slice(0, 4).join(" ")}`,
    } as const;
  }
  const serialized = JSON.stringify(measurements);
  if (serialized.length > 250_000) {
    return { error: "This dataset is too large to save." } as const;
  }
  const metadataSerialized = JSON.stringify({
    sampleContext: payload.sampleContext ?? {},
    intervention: payload.intervention ?? {},
    outcomes: payload.outcomes ?? {},
    bloodTestCollectedAt: payload.bloodTestCollectedAt?.trim().slice(0, 40) ?? "",
    bloodTestReport: payload.bloodTestReport?.trim().slice(0, 200) ?? "",
    bloodTests: normalizeBloodTests(payload.bloodTests),
  });
  if (metadataSerialized.length > 50_000) {
    return { error: "The examination context is too large to save." } as const;
  }

  return {
    value: {
      name,
      sampleDate: payload.sampleDate?.slice(0, 30) ?? "",
      labName: payload.labName?.trim().slice(0, 120) ?? "",
      notes: payload.notes?.trim().slice(0, 4_000) ?? "",
      measurements,
      serialized,
      metadataSerialized,
    },
  } as const;
}

export async function GET(request: Request) {
  const owner = ownerForRequest(request);
  if (!owner) {
    return Response.json(
      { error: "Sign in to view private datasets." },
      { status: 401 },
    );
  }

  try {
    await Promise.all([ensureDatasetSchema(), ensureRevisionSchema()]);
    const url = new URL(request.url);
    const limit = Math.max(1, boundedInteger(url.searchParams.get("limit"), 100, 100));
    const offset = boundedInteger(url.searchParams.get("offset"), 0, 1_000_000);
    const d1 = getD1();
    const totalRow = await d1
      .prepare(
        `SELECT COUNT(*) AS count
         FROM metabolite_datasets
         WHERE owner_email = ?`,
      )
      .bind(owner)
      .first<{ count: number }>();
    const result = await d1
      .prepare(
        `SELECT d.id, d.name, d.sample_date, d.lab_name, d.notes, d.measurements_json, d.metadata_json,
                d.created_at, d.updated_at,
                (SELECT COUNT(*) FROM dataset_revisions r WHERE r.dataset_id = d.id AND r.owner_email = d.owner_email) AS revision_count
         FROM metabolite_datasets d
         WHERE d.owner_email = ?
         ORDER BY d.updated_at DESC, d.id DESC
         LIMIT ? OFFSET ?`,
      )
      .bind(owner, limit, offset)
      .all<DatasetRow>();

    const rows = result.results ?? [];
    const totalCount = Number(totalRow?.count ?? rows.length);
    const nextOffset = offset + rows.length < totalCount
      ? offset + rows.length
      : null;

    return Response.json({
      datasets: rows.map(toDataset),
      totalCount,
      nextOffset,
    });
  } catch {
    return Response.json(
      { error: "The private dataset store could not be reached." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const owner = ownerForRequest(request);
  if (!owner) {
    return Response.json(
      { error: "Sign in to save private datasets." },
      { status: 401 },
    );
  }

  try {
    const checked = validatePayload(
      (await request.json()) as Partial<DatasetPayload>,
    );
    if ("error" in checked) {
      return Response.json({ error: checked.error }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const value = checked.value;
    await ensureDatasetSchema();
    const names = await getD1().prepare('SELECT id, name FROM metabolite_datasets WHERE owner_email = ?').bind(owner).all<{ id: string; name: string }>();
    if (names.results.some(row => datasetNameKey(row.name) === datasetNameKey(value.name))) {
      return Response.json({ error: DUPLICATE_DATASET_NAME }, { status: 409 });
    }
    await getD1()
      .prepare(
        `INSERT INTO metabolite_datasets
           (id, owner_email, name, name_key, sample_date, lab_name, notes,
            measurements_json, metadata_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      )
      .bind(
        id,
        owner,
        value.name,
        datasetNameKey(value.name),
        value.sampleDate,
        value.labName,
        value.notes,
        value.serialized,
        value.metadataSerialized,
      )
      .run();

    const row = await getD1()
      .prepare(
        `SELECT id, name, sample_date, lab_name, notes, measurements_json, metadata_json,
                created_at, updated_at
         FROM metabolite_datasets
         WHERE id = ? AND owner_email = ?`,
      )
      .bind(id, owner)
      .first<DatasetRow>();

    return Response.json({ dataset: row ? toDataset(row) : null }, { status: 201 });
  } catch (error) {
    if (String(error).includes('metabolite_datasets.owner_email') || String(error).includes('metabolite_datasets_owner_name_key_unique')) {
      return Response.json({ error: DUPLICATE_DATASET_NAME }, { status: 409 });
    }
    return Response.json(
      { error: "The dataset could not be saved." },
      { status: 500 },
    );
  }
}
