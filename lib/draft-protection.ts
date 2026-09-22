import { normalizeMeasurement, normalizeMeasurementsForStorage, type DatasetPayload } from './metabolism';
import { normalizeLongitudinalDataset } from './longitudinal';
import { normalizeBloodTests } from './blood-tests';

export const DRAFT_KEY = 'mitotrace-examination-draft';
export type ExaminationDraft = { dataset: DatasetPayload; savedAt: string | null };
export function readExaminationDraft(raw: string | null): ExaminationDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    const dataset = value?.version === 2 ? value.dataset : value;
    if (!dataset || typeof dataset !== 'object' || typeof dataset.name !== 'string' || !dataset.measurements || typeof dataset.measurements !== 'object' || Array.isArray(dataset.measurements)) return null;
    return { dataset, savedAt: value?.version === 2 && typeof value.savedAt === 'string' ? value.savedAt : null };
  } catch { return null; }
}
function stable(value: unknown): string {
  if (value && typeof value === 'object' && !Array.isArray(value)) return JSON.stringify(Object.keys(value).sort().map(key => [key, stable((value as Record<string, unknown>)[key])]));
  return JSON.stringify(value);
}
export function examinationContent(dataset: DatasetPayload) {
  const d = normalizeLongitudinalDataset(dataset);
  const empty = stable(normalizeMeasurement());
  const measurements = Object.fromEntries(Object.entries(normalizeMeasurementsForStorage(d.measurements)).filter(([,m]) => stable(m) !== empty));
  return stable({ name: d.name?.trim() ?? '', sampleDate: d.sampleDate ?? '', labName: d.labName?.trim() ?? '', notes: d.notes?.trim() ?? '', measurements, sampleContext: d.sampleContext, intervention: d.intervention, outcomes: d.outcomes, bloodTestCollectedAt: d.bloodTestCollectedAt ?? '', bloodTestReport: d.bloodTestReport ?? '', bloodTests: normalizeBloodTests(d.bloodTests) });
}
export function draftHasChanges(draft: ExaminationDraft, saved: DatasetPayload[]) {
  const original = saved.find(d => d.id && d.id === draft.dataset.id);
  if (original) return examinationContent(original) !== examinationContent(draft.dataset);
  if (draft.dataset.id) return true;
  return examinationContent(draft.dataset) !== examinationContent({ name: '', sampleDate: '', labName: '', notes: '', measurements: {} });
}
export function canReplaceDraft(saved: string | null, next: unknown, confirm: () => boolean, records?: DatasetPayload[]) {
  if (!saved || saved === JSON.stringify(next)) return true;
  const draft = readExaminationDraft(saved);
  if (draft) {
    if (records && !draftHasChanges(draft, records)) return true;
    const candidate = next as DatasetPayload;
    if (candidate?.measurements && candidate.id === draft.dataset.id && examinationContent(candidate) === examinationContent(draft.dataset)) return true;
  }
  return confirm();
}

export function persistExaminationDraft(storage: () => Pick<Storage, "setItem">, dataset: unknown) {
  try {
    storage().setItem(DRAFT_KEY, JSON.stringify({ version: 2, savedAt: new Date().toISOString(), dataset }));
    return true;
  } catch { return false; }
}
