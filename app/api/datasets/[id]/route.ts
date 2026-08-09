import { ensureDatasetSchema, getD1 } from "../../../../db";
import {
  normalizeMeasurementsForStorage,
  type DatasetPayload,
} from "../../../../lib/metabolism";

function ownerForRequest(request: Request) {
  const email = request.headers.get("oai-authenticated-user-email");
  if (email) return email.toLowerCase();

  const hostname = new URL(request.url).hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "local-preview";
  }
  return null;
}

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const owner = ownerForRequest(request);
  if (!owner) {
    return Response.json(
      { error: "Sign in to update private datasets." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  try {
    const payload = (await request.json()) as Partial<DatasetPayload>;
    const name = cleanText(payload.name, 120);
    if (!name) {
      return Response.json(
        { error: "Give this dataset a name." },
        { status: 400 },
      );
    }

    const rawMeasurements =
      payload.measurements && typeof payload.measurements === "object"
        ? payload.measurements
        : {};
    const measurements = normalizeMeasurementsForStorage(rawMeasurements);
    const serialized = JSON.stringify(measurements);
    if (serialized.length > 250_000) {
      return Response.json(
        { error: "This dataset is too large to save." },
        { status: 400 },
      );
    }
    const metadataSerialized = JSON.stringify({
      sampleContext: payload.sampleContext ?? {},
      intervention: payload.intervention ?? {},
      outcomes: payload.outcomes ?? {},
    });
    if (metadataSerialized.length > 50_000) {
      return Response.json(
        { error: "The examination context is too large to save." },
        { status: 400 },
      );
    }

    await ensureDatasetSchema();
    const result = await getD1()
      .prepare(
        `UPDATE metabolite_datasets
         SET name = ?, sample_date = ?, lab_name = ?, notes = ?,
             measurements_json = ?, metadata_json = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND owner_email = ?`,
      )
      .bind(
        name,
        cleanText(payload.sampleDate, 30),
        cleanText(payload.labName, 120),
        cleanText(payload.notes, 4_000),
        serialized,
        metadataSerialized,
        id,
        owner,
      )
      .run();

    if (!result.meta.changes) {
      return Response.json({ error: "Dataset not found." }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "The dataset could not be updated." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const owner = ownerForRequest(request);
  if (!owner) {
    return Response.json(
      { error: "Sign in to delete private datasets." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  try {
    await ensureDatasetSchema();
    const result = await getD1()
      .prepare(
        "DELETE FROM metabolite_datasets WHERE id = ? AND owner_email = ?",
      )
      .bind(id, owner)
      .run();

    if (!result.meta.changes) {
      return Response.json({ error: "Dataset not found." }, { status: 404 });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "The dataset could not be deleted." },
      { status: 500 },
    );
  }
}
