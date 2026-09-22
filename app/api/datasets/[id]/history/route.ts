import { ensureRevisionSchema, getD1 } from "../../../../../db";
import { normalizeMeasurementsForStorage, type DatasetPayload, type Measurement } from "../../../../../lib/metabolism";
import { normalizeLongitudinalDataset } from "../../../../../lib/longitudinal";

function ownerForRequest(request: Request) {
  const email = request.headers.get("oai-authenticated-user-email");
  if (email) return email.toLowerCase();
  const hostname = new URL(request.url).hostname;
  return hostname === "localhost" || hostname === "127.0.0.1" ? "local-preview" : null;
}

function snapshotToDataset(raw: string, revisionId: string, revisionDate: string): DatasetPayload | null {
  try {
    const row = JSON.parse(raw) as Record<string, string>;
    const metadata = JSON.parse(row.metadata_json || "{}") as Pick<DatasetPayload, "sampleContext" | "intervention" | "outcomes" | "bloodTestCollectedAt" | "bloodTestReport" | "bloodTests">;
    const measurements = normalizeMeasurementsForStorage(JSON.parse(row.measurements_json || "{}") as Record<string, Measurement>);
    return normalizeLongitudinalDataset({
      id: row.id,
      name: row.name,
      sampleDate: row.sample_date,
      labName: row.lab_name,
      notes: row.notes,
      measurements,
      ...metadata,
      createdAt: row.created_at,
      updatedAt: revisionDate,
      revisionCount: 0,
      revisionId,
    } as DatasetPayload & { revisionId: string });
  } catch { return null; }
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = ownerForRequest(request);
  if (!owner) return Response.json({ error: "Sign in to view dataset history." }, { status: 401 });
  try {
    const { id } = await context.params;
    await ensureRevisionSchema();
    const result = await getD1().prepare(
      `SELECT id, snapshot_json, created_at FROM dataset_revisions
       WHERE dataset_id = ? AND owner_email = ? ORDER BY created_at DESC LIMIT 25`,
    ).bind(id, owner).all<{ id: string; snapshot_json: string; created_at: string }>();
    return Response.json({ revisions: (result.results ?? []).map((row) => snapshotToDataset(row.snapshot_json, row.id, row.created_at)).filter(Boolean) });
  } catch {
    return Response.json({ error: "Dataset history could not be loaded." }, { status: 500 });
  }
}
