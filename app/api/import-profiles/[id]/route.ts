import { ensureImportProfileSchema, getD1 } from "../../../../db";

function ownerForRequest(request: Request) {
  const email = request.headers.get("oai-authenticated-user-email");
  if (email) return email.toLowerCase();
  const hostname = new URL(request.url).hostname;
  return hostname === "localhost" || hostname === "127.0.0.1" ? "local-preview" : null;
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = ownerForRequest(request);
  if (!owner) return Response.json({ error: "Sign in to delete import profiles." }, { status: 401 });
  try {
    const { id } = await context.params;
    await ensureImportProfileSchema();
    const result = await getD1().prepare(
      "DELETE FROM lab_import_profiles WHERE id = ? AND owner_email = ?",
    ).bind(id, owner).run();
    if (!result.meta.changes) return Response.json({ error: "Import profile not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "The import profile could not be deleted." }, { status: 500 });
  }
}
