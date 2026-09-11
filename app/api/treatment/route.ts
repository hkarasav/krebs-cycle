import { getD1 } from '../../../db';
import { validateSupplement, validatePlan, validatePlanDates, TREATMENT_ERRORS, type TreatmentPlan, type Supplement } from '../../../lib/treatment';
import { normalizeMeasurementsForStorage, type DatasetPayload } from '../../../lib/metabolism';
import catalogue from '../../../data/store-supplements.json';
import { supplementPhotos, supplementPhotoVersion } from '../../../lib/supplement-photos';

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
async function importCatalogue(ownerKey: string) {
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ownerKey)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const markerId = `catalogue:${catalogue.version}:${digest}`;
  const clarificationId = `catalogue:${catalogue.clarificationVersion}:${digest}`;
  const db = getD1();
  if (await db.prepare('SELECT id FROM treatment_records WHERE id = ? AND owner_key = ?').bind(markerId, ownerKey).first()) {
    if (await db.prepare('SELECT id FROM treatment_records WHERE id = ? AND owner_key = ?').bind(clarificationId, ownerKey).first()) return json({ imported: 0, clarified: 0 });
    // Only untouched automatic imports are eligible. Never recreate deleted records,
    // overwrite a patient's edits, or change historical treatment snapshots.
    const updates = catalogue.products.map(product => db.prepare("UPDATE treatment_records SET payload_json = ?, revision = revision + 1 WHERE id = ? AND owner_key = ? AND kind = 'product' AND revision = 1 AND NOT EXISTS (SELECT 1 FROM treatment_records WHERE id = ? AND owner_key = ?)").bind(JSON.stringify(validateSupplement(product.data)), `store:${product.key}:${digest}`, ownerKey, clarificationId, ownerKey));
    updates.push(db.prepare("INSERT OR IGNORE INTO treatment_records (id, owner_key, kind, payload_json, revision) VALUES (?, ?, 'catalogue-import', ?, 1)").bind(clarificationId, ownerKey, JSON.stringify({ version: catalogue.clarificationVersion })));
    const result = await db.batch(updates);
    return json({ imported: 0, clarified: result.slice(0,-1).reduce((n,r)=>n+(r.meta.changes || 0),0) });
  }
  const statements = catalogue.products.map(product => {
    const payload = JSON.stringify(validateSupplement(product.data));
    return db.prepare("INSERT OR IGNORE INTO treatment_records (id, owner_key, kind, payload_json, revision) SELECT ?, ?, 'product', ?, 1 WHERE NOT EXISTS (SELECT 1 FROM treatment_records WHERE id = ? AND owner_key = ?)").bind(`store:${product.key}:${digest}`, ownerKey, payload, markerId, ownerKey);
  });
  statements.push(db.prepare("INSERT OR IGNORE INTO treatment_records (id, owner_key, kind, payload_json, revision) VALUES (?, ?, 'catalogue-import', ?, 1)").bind(markerId, ownerKey, JSON.stringify({ version: catalogue.version, importedAt: new Date().toISOString() })));
  statements.push(db.prepare("INSERT OR IGNORE INTO treatment_records (id, owner_key, kind, payload_json, revision) VALUES (?, ?, 'catalogue-import', ?, 1)").bind(clarificationId, ownerKey, JSON.stringify({ version: catalogue.clarificationVersion })));
  // One transaction prevents half-imports; the marker makes retries and concurrent loads safe.
  const result = await db.batch(statements);
  return json({ imported: result.slice(0, -2).reduce((n, r) => n + (r.meta.changes || 0), 0), clarified: 0 });
}
export async function GET(request: Request) {
  const owner = identity(request); if (!owner) return json({ error: 'signin' }, 401);
  try {
    const cursor = new URL(request.url).searchParams.get('after') || '';
    const result = await getD1().prepare("SELECT id, kind, payload_json, revision FROM treatment_records WHERE owner_key = ? AND kind IN ('product', 'plan') AND id > ? ORDER BY id LIMIT 101").bind(owner.key, cursor).all<Row>();
    const rows = result.results ?? [];
    return json({ records: rows.slice(0, 100).map(decode), next: rows.length > 100 ? rows[99].id : null });
  } catch { return json({ error: 'unavailable' }, 503); }
}

async function importProductPhotos(ownerKey: string) {
  if (!supplementPhotos.length) return 0;
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ownerKey)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const marker = `catalogue:${supplementPhotoVersion}:${digest}`;
  const db = getD1();
  if (await db.prepare('SELECT id FROM treatment_records WHERE id = ? AND owner_key = ?').bind(marker, ownerKey).first()) return 0;
  // Add only image metadata, never replace ingredients, edits, deleted products
  // or historical plan snapshots. Exact identity guards prevent false matches.
  const statements = supplementPhotos.map(photo => db.prepare(`UPDATE treatment_records
    SET payload_json = json_set(payload_json, '$.photoKey', ?), revision = revision + 1
    WHERE id = ? AND owner_key = ? AND kind = 'product'
    AND json_extract(payload_json, '$.photoKey') IS NULL
    AND json_extract(payload_json, '$.name') = ? AND json_extract(payload_json, '$.brand') = ?
    AND json_extract(payload_json, '$.formula') = ? AND json_extract(payload_json, '$.source') = ?
    AND NOT EXISTS (SELECT 1 FROM treatment_records WHERE id = ? AND owner_key = ?)`)
    .bind(photo.key, `store:${photo.key}:${digest}`, ownerKey, photo.name, photo.brand, photo.formula, photo.catalogueSource, marker, ownerKey));
  statements.push(db.prepare("INSERT OR IGNORE INTO treatment_records (id, owner_key, kind, payload_json, revision) VALUES (?, ?, 'catalogue-import', ?, 1)").bind(marker, ownerKey, JSON.stringify({ version: supplementPhotoVersion })));
  const result = await db.batch(statements);
  return result.slice(0, -1).reduce((count, r) => count + (r.meta.changes || 0), 0);
}
export async function POST(request: Request) {
  const owner = identity(request); if (!owner) return json({ error: 'signin' }, 401);
  // Reject cross-origin browser writes without disclosing account records.
  if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'signin' }, 403);
  try {
    const text = await request.text(); if (text.length > 200_000) return json({ error: 'large' }, 413);
    let body; try { body = JSON.parse(text); } catch { return json({ error: 'invalid' }, 400); }
    if (body?.action === 'import-catalogue') {
      const imported = await importCatalogue(owner.key);
      const photosAdded = await importProductPhotos(owner.key);
      const counts = await imported.json() as { imported: number; clarified: number };
      return json({ ...counts, photosAdded });
    }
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
    const result = await getD1().prepare("DELETE FROM treatment_records WHERE owner_key = ? AND id = ? AND revision = ? AND kind IN ('product', 'plan')").bind(owner.key, id, revision).run();
    return result.meta.changes === 1 ? json({ deleted: true }) : json({ error: 'conflict' }, 409);
  } catch { return json({ error: 'unavailable' }, 503); }
}
