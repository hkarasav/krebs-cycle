import { getD1 } from '../../../db';
import { validateSupplement, validatePlan, validatePlanDates, TREATMENT_ERRORS, type TreatmentPlan, type Supplement } from '../../../lib/treatment';
import { normalizeMeasurementsForStorage, type DatasetPayload } from '../../../lib/metabolism';

type Row = { id: string; kind: 'product' | 'plan'; payload_json: string; revision: number };
function identity(request: Request) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email')?.toLowerCase();
  if (id && email) return { key: id, email };
  const host = new URL(request.url).hostname;
  return host === 'localhost' || host === '127.0.0.1' ? { key: 'local-preview', email: 'local-preview' } : null;
}
const decode = (r: Row) => ({ id: r.id, kind: r.kind, revision: r.revision, data: JSON.parse(r.payload_json) });
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
export async function GET(request: Request) {
  const owner = identity(request); if (!owner) return json({ error: 'signin' }, 401);
  try {
    const cursor = new URL(request.url).searchParams.get('after') || '';
    const result = await getD1().prepare('SELECT id, kind, payload_json, revision FROM treatment_records WHERE owner_key = ? AND id > ? ORDER BY id LIMIT 101').bind(owner.key, cursor).all<Row>();
    const rows = result.results ?? [];
    return json({ records: rows.slice(0, 100).map(decode), next: rows.length > 100 ? rows[99].id : null });
  } catch { return json({ error: 'unavailable' }, 503); }
}
export async function POST(request: Request) {
  const owner = identity(request); if (!owner) return json({ error: 'signin' }, 401);
  // Reject cross-origin browser writes without disclosing account records.
  if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'signin' }, 403);
  try {
    const text = await request.text(); if (text.length > 200_000) return json({ error: 'large' }, 413);
    let body; try { body = JSON.parse(text); } catch { return json({ error: 'invalid' }, 400); }
    if (!body || typeof body !== 'object' || !['product','plan'].includes(body.kind) || typeof body.id !== 'string' || body.id.length > 100 || !body.id || !Number.isInteger(body.revision) || body.revision < 0) return json({ error: 'invalid' }, 400);
    const db = getD1();
    const existing = await db.prepare('SELECT id, kind, payload_json, revision FROM treatment_records WHERE owner_key = ? AND id = ?').bind(owner.key, body.id).first<Row>();
    if ((existing?.revision ?? 0) !== body.revision || (existing && existing.kind !== body.kind)) return json({ error: 'conflict' }, 409);
    let data: Supplement | TreatmentPlan;
    if (body.kind === 'product') data = validateSupplement(body.data);
    else {
      const plan = validatePlan(body.data);
      const old = existing ? JSON.parse(existing.payload_json) as TreatmentPlan : undefined;
      async function examination(id: string, snapshot?: DatasetPayload) {
        if (snapshot?.id === id) return snapshot;
        const row = await db.prepare('SELECT id, name, sample_date, lab_name, notes, measurements_json, metadata_json, updated_at FROM metabolite_datasets WHERE owner_email = ? AND id = ?').bind(owner!.email, id).first<{ id: string; name: string; sample_date: string; lab_name: string; notes: string; measurements_json: string; metadata_json: string; updated_at: string }>();
        if (!row) throw new Error('exams');
        const metadata = JSON.parse(row.metadata_json || '{}');
        return { id: row.id, name: row.name, sampleDate: row.sample_date, labName: row.lab_name, notes: row.notes, measurements: normalizeMeasurementsForStorage(JSON.parse(row.measurements_json)), sampleContext: metadata.sampleContext, intervention: metadata.intervention, outcomes: metadata.outcomes, updatedAt: row.updated_at } as DatasetPayload;
      }
      plan.baseline = await examination(plan.baselineId, old?.baseline);
      plan.followup = plan.followupId ? await examination(plan.followupId, old?.followup) : undefined;
      for (const entry of plan.entries) {
        const previous = old?.entries.find(e => e.lineId === entry.lineId && e.productId === entry.productId);
        if (previous?.product) entry.product = previous.product;
        else {
          const product = await db.prepare("SELECT payload_json FROM treatment_records WHERE owner_key = ? AND id = ? AND kind = 'product'").bind(owner.key, entry.productId).first<{ payload_json: string }>();
          if (!product) throw new Error('product');
          entry.product = validateSupplement(JSON.parse(product.payload_json));
        }
      }
      validatePlanDates(plan); data = plan;
    }
    const payload = JSON.stringify(data); if (payload.length > 500_000) return json({ error: 'large' }, 413);
    const result = existing
      ? await db.prepare('UPDATE treatment_records SET payload_json = ?, revision = revision + 1 WHERE owner_key = ? AND id = ? AND revision = ?').bind(payload, owner.key, body.id, body.revision).run()
      : await db.prepare('INSERT OR IGNORE INTO treatment_records (id, owner_key, kind, payload_json, revision) VALUES (?, ?, ?, ?, 1)').bind(body.id, owner.key, body.kind, payload).run();
    if (result.meta.changes !== 1) return json({ error: 'conflict' }, 409);
    return json({ record: { id: body.id, kind: body.kind, revision: body.revision + 1, data } });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    if (Object.hasOwn(TREATMENT_ERRORS, code)) return json({ error: code }, 400);
    return json({ error: 'unavailable' }, 503);
  }
}
export async function DELETE(request: Request) {
  const owner = identity(request); if (!owner) return json({ error: 'signin' }, 401);
  if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'signin' }, 403);
  const url = new URL(request.url), id = url.searchParams.get('id'), revision = Number(url.searchParams.get('revision'));
  if (!id || !Number.isInteger(revision) || revision < 1) return json({ error: 'invalid' }, 400);
  try {
    const result = await getD1().prepare('DELETE FROM treatment_records WHERE owner_key = ? AND id = ? AND revision = ?').bind(owner.key, id, revision).run();
    return result.meta.changes === 1 ? json({ deleted: true }) : json({ error: 'conflict' }, 409);
  } catch { return json({ error: 'unavailable' }, 503); }
}
