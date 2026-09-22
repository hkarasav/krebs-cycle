import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'vite';

const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE metabolite_datasets (id TEXT PRIMARY KEY, owner_email TEXT NOT NULL, name TEXT NOT NULL, sample_date TEXT, lab_name TEXT, notes TEXT, measurements_json TEXT, metadata_json TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE dataset_revisions (id TEXT PRIMARY KEY, dataset_id TEXT, owner_email TEXT, snapshot_json TEXT, created_at TEXT);`);
db.exec(await readFile(new URL('../drizzle/0006_jazzy_cassandra_nova.sql', import.meta.url), 'utf8'));
const binding = { prepare(sql) { return { bind(...params) { return {
  async first() { return db.prepare(sql).get(...params) ?? null; },
  async all() { return { results: db.prepare(sql).all(...params) }; },
  async run() { return { success: true, meta: { changes: Number(db.prepare(sql).run(...params).changes) } }; },
}; } }; }, async batch(statements) { db.exec('BEGIN'); try { const results=[]; for (const s of statements) results.push(await s.run()); db.exec('COMMIT'); return results; } catch(e) { db.exec('ROLLBACK'); throw e; } } };
globalThis.__datasetSavingDB = binding;
const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'silent', server: { middlewareMode: true }, plugins: [{ name: 'dataset-test-db', enforce: 'pre', resolveId(source, importer) { if (source.endsWith('/db') && importer?.replaceAll('\\','/').includes('/api/datasets/')) return '\0dataset-test-db'; }, load(id) { if (id === '\0dataset-test-db') return 'export const getD1 = () => globalThis.__datasetSavingDB; export const ensureDatasetSchema = async () => {}; export const ensureRevisionSchema = async () => {};'; } }] });
const api = await vite.ssrLoadModule('/app/api/datasets/route.ts');
const itemApi = await vite.ssrLoadModule('/app/api/datasets/[id]/route.ts');
const draft = await vite.ssrLoadModule('/lib/draft-protection.ts');
after(async () => { await vite.close(); db.close(); delete globalThis.__datasetSavingDB; });
const exam = (name) => ({ name, sampleDate: '2026-01-01', labName: 'Lab', notes: '', measurements: { citrate: { value: '150', unit: 'mg/L', low: '0', high: '100' } }, bloodTestCollectedAt: '2026-01-01T08:30', bloodTestReport: 'BIO', bloodTests: { wbc: { value: '4.2', unit: 'x10^3/µL', referenceRange: '4.0-10.5', specimen: 'Whole blood', method: '', note: '' } } });
const request = (method, data, owner = 'patient@example.com') => new Request('https://test.invalid/api/datasets', { method, headers: { 'content-type': 'application/json', 'oai-authenticated-user-email': owner }, body: JSON.stringify(data) });

test('names are unique per patient across new records, edits, Greek case and whitespace', async () => {
  const created = await api.POST(request('POST', exam('Πρώτες εξετάσεις')));
  assert.equal(created.status, 201);
  const original = (await created.json()).dataset;
  assert.equal(original.bloodTests.wbc.value, '4.2');
  assert.equal(JSON.parse(db.prepare('SELECT metadata_json FROM metabolite_datasets WHERE id = ?').get(original.id).metadata_json).bloodTestReport, 'BIO');
  assert.equal((await api.POST(request('POST', exam('  Πρώτες   εξετάσεις  ')))).status, 409);
  assert.equal((await api.POST(request('POST', exam('Πρώτες εξετάσεις'.toLocaleUpperCase('el-GR'))))).status, 409);
  assert.equal((await api.POST(request('POST', exam('Πρώτες εξετάσεις'), 'other@example.com'))).status, 201);
  const edited = { ...original, measurements: { ...original.measurements, citrate: { ...original.measurements.citrate, value: '125' } } };
  const response = await itemApi.PUT(request('PUT', edited), { params: Promise.resolve({id: original.id}) });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).dataset.id, original.id);
  assert.equal(JSON.parse(db.prepare('SELECT snapshot_json FROM dataset_revisions WHERE dataset_id = ?').get(original.id).snapshot_json).measurements_json.includes('150'), true);
  assert.equal((await itemApi.PUT(request('PUT', edited), { params: Promise.resolve({id: original.id}) })).status, 409);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM dataset_revisions WHERE dataset_id = ?').get(original.id).n, 1);
  const restore = await itemApi.PUT(request('PUT', {...original, revisionCount: 1}), {params: Promise.resolve({id: original.id})});
  assert.equal(restore.status, 200);
  assert.equal((await restore.json()).dataset.revisionCount, 2);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM dataset_revisions WHERE dataset_id = ?').get(original.id).n, 2);
  const second = (await (await api.POST(request('POST', exam('Follow-up')))).json()).dataset;
  assert.equal((await itemApi.PUT(request('PUT', {...second,name: original.name}), {params: Promise.resolve({id:second.id})})).status, 409);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM dataset_revisions WHERE dataset_id = ?').get(second.id).n, 0);
});
test('database uniqueness rejects competing creations without overwriting either record', async () => {
  const responses = await Promise.all([api.POST(request('POST', exam('Concurrent'))), api.POST(request('POST', exam('Concurrent')))]);
  assert.deepEqual(responses.map(r=>r.status).sort(), [201,409]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM metabolite_datasets WHERE name = 'Concurrent'").get().n, 1);
});
test('legacy duplicate names survive migration but cannot acquire a conflicting name on save', async () => {
  db.prepare("INSERT INTO metabolite_datasets (id, owner_email, name) VALUES ('legacy-a','patient@example.com','Legacy')").run();
  db.prepare("INSERT INTO metabolite_datasets (id, owner_email, name) VALUES ('legacy-b','patient@example.com','Legacy')").run();
  assert.equal((await api.POST(request('POST', exam('Legacy')))).status, 409);
  assert.equal((await itemApi.PUT(request('PUT', exam('Legacy')), {params:Promise.resolve({id:'legacy-a'})})).status, 409);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM metabolite_datasets WHERE name = 'Legacy'").get().n, 2);
});
test('draft recovery compares content, preserves edits, and reads legacy drafts', () => {
  const original = {...exam('First exams before Keto'),id:'saved'};
  const legacy = JSON.stringify(original);
  assert.equal(draft.draftHasChanges(draft.readExaminationDraft(legacy), [original]), false);
  assert.equal(draft.canReplaceDraft(legacy, exam('New'), () => { throw Error('Should not warn'); }, [original]), true);
  const edited = {...original, notes:'Unsaved changes'};
  let raw;
  draft.persistExaminationDraft(() => ({setItem(_k,v){raw=v;}}), edited);
  assert.ok(draft.readExaminationDraft(raw).savedAt);
  assert.equal(draft.draftHasChanges(draft.readExaminationDraft(raw), [original]), true);
  assert.equal(draft.canReplaceDraft(raw, exam('New'), () => false, [original]), false);
  assert.equal(draft.draftHasChanges(draft.readExaminationDraft(raw), [edited]), false);
  assert.equal(draft.draftHasChanges(draft.readExaminationDraft(raw), []), true);
  assert.equal(draft.readExaminationDraft('{broken'), null);
});
