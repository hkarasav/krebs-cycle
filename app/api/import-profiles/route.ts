import { ensureImportProfileSchema, getD1 } from "../../../db";
import type { CsvColumnMapping } from "../../../lib/csv";

type ProfileRow = {
  id: string;
  name: string;
  header_signature: string;
  mapping_json: string;
  created_at: string;
  updated_at: string;
};

function ownerForRequest(request: Request) {
  const email = request.headers.get("oai-authenticated-user-email");
  if (email) return email.toLowerCase();
  const hostname = new URL(request.url).hostname;
  return hostname === "localhost" || hostname === "127.0.0.1" ? "local-preview" : null;
}

function toProfile(row: ProfileRow) {
  let mapping: CsvColumnMapping = {};
  try { mapping = JSON.parse(row.mapping_json) as CsvColumnMapping; } catch { mapping = {}; }
  return {
    id: row.id,
    name: row.name,
    headerSignature: row.header_signature,
    mapping,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET(request: Request) {
  const owner = ownerForRequest(request);
  if (!owner) return Response.json({ error: "Sign in to view import profiles." }, { status: 401 });
  try {
    await ensureImportProfileSchema();
    const result = await getD1().prepare(
      `SELECT id, name, header_signature, mapping_json, created_at, updated_at
       FROM lab_import_profiles WHERE owner_email = ? ORDER BY updated_at DESC LIMIT 50`,
    ).bind(owner).all<ProfileRow>();
    return Response.json({ profiles: (result.results ?? []).map(toProfile) });
  } catch {
    return Response.json({ error: "Import profiles could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const owner = ownerForRequest(request);
  if (!owner) return Response.json({ error: "Sign in to save import profiles." }, { status: 401 });
  try {
    const payload = await request.json() as { name?: string; headerSignature?: string; mapping?: CsvColumnMapping };
    const name = payload.name?.trim().slice(0, 120) ?? "";
    const signature = payload.headerSignature?.slice(0, 8_000) ?? "";
    const mapping = payload.mapping && typeof payload.mapping === "object" ? payload.mapping : {};
    if (!name) return Response.json({ error: "Give this import profile a name." }, { status: 400 });
    const mappingJson = JSON.stringify(mapping);
    if (mappingJson.length > 20_000) return Response.json({ error: "This mapping is too large." }, { status: 400 });
    const id = crypto.randomUUID();
    await ensureImportProfileSchema();
    await getD1().prepare(
      `INSERT INTO lab_import_profiles
       (id, owner_email, name, header_signature, mapping_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    ).bind(id, owner, name, signature, mappingJson).run();
    return Response.json({ profile: { id, name, headerSignature: signature, mapping } }, { status: 201 });
  } catch {
    return Response.json({ error: "The import profile could not be saved." }, { status: 500 });
  }
}
