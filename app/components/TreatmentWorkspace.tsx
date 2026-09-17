"use client";

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LanguageSelector, useLanguage, translateUiText } from './LanguageProvider';
import { collectDatasetPages } from '../../lib/dataset-pages';
import SupplementPhoto from './SupplementPhoto';
import ModalDrawer from './ModalDrawer';
import LocalDateInput from './LocalDateInput';
import { displayDate } from '../../lib/date-format';
import { examinationPlans } from '../../lib/examination-plans';
import { findSupplementChoice, supplementSearchLabel, treatmentExaminationChoices, treatmentProductChoices } from '../../lib/treatment';
import { measurementResultLabel, type DatasetPayload, type Measurement } from '../../lib/metabolism';
import { INGREDIENT_CATEGORIES, INGREDIENT_UNITS, TREATMENT_ERRORS, defaultSupplementEnd, defaultSupplementStart, entryDoseBasis, euAdultNrvCoverage, ingredientExposure, planIngredientTotals, supplementDoseBasis, supplementPeriodDateIssue, treatmentResponse, validatePlan, validateSupplement, type DoseUnit, type Ingredient, type Supplement, type SupplementPeriodDateIssue, type TreatmentPlan, type TreatmentRecord } from '../../lib/treatment';

type ProductRecord = TreatmentRecord<Supplement>;
type PlanRecord = TreatmentRecord<TreatmentPlan>;
type AnyRecord = ProductRecord | PlanRecord;
const emptyIngredient = (): Ingredient => ({ name: '', form: '', category: 'vitamin', amount: '', unit: 'mg' });
const emptyProduct = (): Supplement => ({ name: '', brand: '', formula: '', serving: '', source: '', reviewedOn: '', verified: false, ingredients: [emptyIngredient()], otherIngredients: '' });
const emptyPlan = (baselineId = ''): TreatmentPlan => ({ name: '', baselineId, followupId: '', clinician: '', diet: '', dietActual: '', events: '', entries: [] });
const newRecord = (kind: 'product' | 'plan', data: Supplement | TreatmentPlan): AnyRecord => ({ id: crypto.randomUUID(), kind, revision: 0, data } as AnyRecord);

export default function TreatmentWorkspace({ examinationId = '' }: { examinationId?: string }) {
  const { language } = useLanguage();
  const t = (en: string, el: string) => language === 'el' ? el : en;
  const [records, setRecords] = useState<AnyRecord[]>([]);
  const [datasets, setDatasets] = useState<DatasetPayload[]>([]);
  const [editing, setEditing] = useState<AnyRecord | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [query, setQuery] = useState('');
  const [productSearches, setProductSearches] = useState<Record<string,string>>({});
  const [tab, setTab] = useState<'plan' | 'product'>('plan');
  const [nutrientTotalsOpen, setNutrientTotalsOpen] = useState(false);
  const [nutrientTotalsDate, setNutrientTotalsDate] = useState('');
  const [nutrientSearch, setNutrientSearch] = useState('');
  const lock = useRef(false);
  const reportRef = useRef<HTMLElement>(null);
  const products = records.filter(r => r.kind === 'product') as ProductRecord[];
  const plans = records.filter(r => r.kind === 'plan') as PlanRecord[];
  const examination = datasets.find(d => d.id === examinationId);
  const linkedPlans = examinationPlans(plans, datasets, examinationId);
  const visibleRecords = tab === 'product' ? products : linkedPlans.prescribed;
  const p = editing?.kind === 'product' ? editing.data as Supplement : null;
  const plan = editing?.kind === 'plan' ? editing.data as TreatmentPlan : null;
  const totalsPlan = plan ? { ...plan, entries: plan.entries.map(entry => ({ ...entry, product: entry.product || products.find(product => product.id === entry.productId)?.data })) } : null;
  const nutrientTotals = totalsPlan ? planIngredientTotals(totalsPlan, nutrientTotalsDate) : null;
  const nutrientSearchKey = nutrientSearch.normalize('NFC').trim().toLocaleLowerCase();
  const visibleNutrientTotals = nutrientTotals?.totals.filter(row => !nutrientSearchKey || [row.name, ...row.forms, ...row.products].some(value => value.normalize('NFC').toLocaleLowerCase().includes(nutrientSearchKey))) ?? [];
  const report = plan && !dirty && editing?.revision ? treatmentResponse(plan) : null;
  const exposure = plan && !dirty && editing?.revision ? ingredientExposure(plan) : null;

  async function load() {
    setLoading(true); setError('');
    try {
      const seed = await fetch('/api/treatment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'import-catalogue' }) });
      if (!seed.ok) { const result = await seed.json() as { error?: string }; throw new Error(result.error || 'unavailable'); }
      const loaded: AnyRecord[] = []; let cursor = '';
      do {
        const response = await fetch('/api/treatment' + (cursor ? '?after=' + encodeURIComponent(cursor) : ''), { cache: 'no-store' });
        const result = await response.json() as { records: AnyRecord[]; next: string | null; error?: string }; if (!response.ok) throw new Error(result.error);
        loaded.push(...result.records); if (result.next && result.next <= cursor) throw new Error('unavailable'); cursor = result.next || '';
      } while (cursor);
      const examinations = await collectDatasetPages<DatasetPayload>(async offset => {
        const response = await fetch('/api/datasets?limit=100&offset=' + offset, { cache: 'no-store' });
        if (!response.ok) throw new Error('unavailable'); return response.json();
      });
      setRecords(loaded); setDatasets(examinations.datasets.sort((a,b) => a.sampleDate.localeCompare(b.sampleDate)));
    } catch (e) { setError(e instanceof Error ? e.message : 'unavailable'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function select(record: AnyRecord | null): boolean {
    if (lock.current || (dirty && !window.confirm(t('Discard unsaved edits?', 'Απόρριψη μη αποθηκευμένων αλλαγών;')))) return false;
    setEditing(record ? structuredClone(record) : null); setDirty(false); setError(''); setSaved(false); setProductSearches({});
    if (record) setTab(record.kind);
    return true;
  }
  function change(patch: Partial<Supplement> | Partial<TreatmentPlan>) {
    if (!editing || lock.current) return;
    setEditing({ ...editing, data: { ...editing.data, ...patch } } as AnyRecord); setDirty(true); setSaved(false);
  }
  function openDoctorPlan() {
    if (!examination?.id) return;
    if (linkedPlans.prescribed.length) { select(linkedPlans.prescribed[0]); return; }
    select({ id: `examination-plan:${examination.id}`, kind: 'plan', revision: 0,
      data: { ...emptyPlan(examination.id), name: examination.name } });
  }
  function showExaminationPrescriptions() {
    if (lock.current) return;
    if (linkedPlans.prescribed.length) {
      if (!select(linkedPlans.prescribed[0])) return;
    } else if (editing && !select(null)) return;
    setQuery('');
    setTab('plan');
  }
  function reviewPrevious(record: PlanRecord) {
    if (lock.current || (dirty && !window.confirm(t('Discard unsaved edits?', 'Απόρριψη μη αποθηκευμένων αλλαγών;')))) return;
    const changed = record.data.followupId !== examinationId;
    setEditing(structuredClone({ ...record, data: { ...record.data, followupId: examinationId } }));
    setDirty(changed); setSaved(false); setError(''); setProductSearches({}); setTab('plan');
  }
  function openNutrientTotals() {
    if (!plan?.entries.length) return;
    const latestStart = plan.entries.map(entry => entry.start).filter(Boolean).sort().at(-1);
    setNutrientTotalsDate(latestStart || examination?.sampleDate || '');
    setNutrientSearch('');
    setNutrientTotalsOpen(true);
  }
  function supplementDateMessage(issue: SupplementPeriodDateIssue, baselineDate: string, followupDate: string) {
    const messages: Record<SupplementPeriodDateIssue, [string, string]> = {
      'start-required': ['Enter a valid start date for the first supplement.', 'Εισαγάγετε έγκυρη ημερομηνία έναρξης για το πρώτο συμπλήρωμα.'],
      'start-before-baseline': [`The first supplement cannot start before the examination date (${displayDate(baselineDate)}).`, `Το πρώτο συμπλήρωμα δεν μπορεί να αρχίζει πριν από την ημερομηνία εξέτασης (${displayDate(baselineDate)}).`],
      'start-on-or-after-followup': [`The first supplement must start before the follow-up examination (${displayDate(followupDate)}).`, `Το πρώτο συμπλήρωμα πρέπει να αρχίζει πριν από την επανεξέταση (${displayDate(followupDate)}).`],
      'end-invalid': ['Enter a valid end date or leave it blank for ongoing use.', 'Εισαγάγετε έγκυρη ημερομηνία λήξης ή αφήστε την κενή για συνεχιζόμενη λήψη.'],
      'end-before-start': ['The first supplement end date cannot be before its start date.', 'Η ημερομηνία λήξης του πρώτου συμπληρώματος δεν μπορεί να προηγείται της έναρξης.'],
    };
    return messages[issue][language === 'el' ? 1 : 0];
  }
  function checkFirstSupplementDates(candidate = plan) {
    if (!candidate?.entries.length) return true;
    const baselineDate = candidate.baseline?.sampleDate || datasets.find(d => d.id === candidate.baselineId)?.sampleDate || examination?.sampleDate || '';
    const followupDate = candidate.followup?.sampleDate || datasets.find(d => d.id === candidate.followupId)?.sampleDate || '';
    const issue = supplementPeriodDateIssue(candidate.entries[0], baselineDate, followupDate);
    if (!issue) return true;
    setError('date');
    window.alert(supplementDateMessage(issue, baselineDate, followupDate));
    return false;
  }
  function addSupplementPeriod() {
    if (!plan || (plan.entries.length && !checkFirstSupplementDates(plan))) return;
    const baselineDate = plan.baseline?.sampleDate || datasets.find(d => d.id === plan.baselineId)?.sampleDate || examination?.sampleDate || '';
    change({ entries: [...plan.entries, { lineId: crypto.randomUUID(), productId: '', prescribed: '', actual: '', doseUnit: 'serving', unitsPerServing: '1', daysPerWeek: '7', start: defaultSupplementStart(plan.entries, baselineDate), end: defaultSupplementEnd(plan.entries), notes: '' }] });
  }
  async function save() {
    if (!editing || lock.current) return;
    if (editing.kind === 'plan' && !checkFirstSupplementDates(editing.data as TreatmentPlan)) return;
    lock.current = true; setBusy(true); setError(''); setSaved(false);
    try {
      if (editing.kind === 'plan' && (editing.data as TreatmentPlan).entries.some(entry => !entry.productId)) throw new Error('choice');
      const data = editing.kind === 'product' ? validateSupplement(editing.data) : validatePlan(editing.data);
      const response = await fetch('/api/treatment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...editing, data }) });
      const result = await response.json() as { record: AnyRecord; error?: string }; if (!response.ok) throw new Error(result.error);
      setRecords(current => [...current.filter(r => r.id !== result.record.id), result.record]);
      setEditing(result.record); setDirty(false); setSaved(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'unavailable'); }
    finally { lock.current = false; setBusy(false); }
  }
  async function remove() {
    if (!editing || !editing.revision || lock.current || !window.confirm(t('Permanently delete this record? Existing treatment snapshots are kept. This cannot be undone.', 'Οριστική διαγραφή αυτής της εγγραφής; Τα υπάρχοντα στιγμιότυπα αγωγής διατηρούνται. Δεν αναιρείται.'))) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const response = await fetch('/api/treatment?id=' + encodeURIComponent(editing.id) + '&revision=' + editing.revision, { method: 'DELETE' });
      const result = await response.json() as { error?: string }; if (!response.ok) throw new Error(result.error);
      setRecords(current => current.filter(r => r.id !== editing.id)); setEditing(null); setDirty(false); setSaved(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'unavailable'); }
    finally { lock.current = false; setBusy(false); }
  }
  function download(text: string, filename: string, type = 'text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const input = (label: string, value: string, onChange: (value: string) => void, type = 'text', required = false) => <label>{label}{type === 'date' ? <LocalDateInput value={value} required={required} onValueChange={onChange} /> : <input type={type} value={value} required={required} onChange={e => onChange(e.target.value)} />}</label>;
  const area = (label: string, value: string, onChange: (value: string) => void) => <label>{label}<textarea rows={3} value={value} onChange={e => onChange(e.target.value)} /></label>;
  const category = (c: string) => ({ vitamin: t('Vitamin','Βιταμίνη'), mineral: t('Mineral','Μέταλλο'), lipid: t('Lipid','Λιπίδιο'), 'amino-acid': t('Amino acid','Αμινοξύ'), botanical: t('Botanical','Φυτικό'), other: t('Other','Άλλο') }[c] || c);
  const number = (n: number) => n.toLocaleString(language === 'el' ? 'el-GR' : 'en-GB', { maximumFractionDigits: 4 });
  const percentage = (n: number) => n.toLocaleString(language === 'el' ? 'el-GR' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const translated = (s: string) => language === 'el' ? translateUiText(s) : s;
  const resultLabel = (m?: Measurement) => m ? translated(measurementResultLabel(m)) : '—';
  const range = (m?: Measurement) => m && (m.low || m.high) ? `${m.low || '—'} – ${m.high || '—'} ${m.unit}` : t('Not recorded', 'Δεν καταγράφηκε');
  const transition = (key: string) => ({ 'not-comparable': t('Not comparable','Μη συγκρίσιμο'), 'range-review': t('Review missing or changed ranges','Έλεγχος ελλιπών ή αλλαγμένων ορίων'), 'in-range': t('Now within the same laboratory range','Τώρα εντός του ίδιου εργαστηριακού εύρους'), 'new-outside': t('New result outside the same range','Νέο αποτέλεσμα εκτός του ίδιου εύρους'), outside: t('Remains outside range','Παραμένει εκτός εύρους'), 'in-range-both': t('Within range at both examinations','Εντός εύρους και στις δύο εξετάσεις') }[key] || key);
  const doseUnitName = (unit: DoseUnit, singular = false) => ({
    capsule: singular ? t('capsule', 'κάψουλα') : t('capsules', 'κάψουλες'), tablet: singular ? t('tablet', 'δισκίο') : t('tablets', 'δισκία'),
    scoop: singular ? t('scoop', 'μεζούρα') : t('scoops', 'μεζούρες'), sachet: singular ? t('sachet', 'φακελίσκος') : t('sachets', 'φακελίσκοι'),
    drop: singular ? t('drop', 'σταγόνα') : t('drops', 'σταγόνες'), mL: 'mL', serving: singular ? t('label serving', 'μερίδα ετικέτας') : t('label servings', 'μερίδες ετικέτας'),
  }[unit]);
  function examOptions(currentId: string, snapshot?: DatasetPayload, afterDate?: string): ReactNode {
    const choices = treatmentExaminationChoices(datasets, currentId, snapshot);
    return choices.filter(d => !afterDate || d.sampleDate > afterDate || d.id === currentId).map(d => <option key={d.id} value={d.id}>{d.name} · {displayDate(d.sampleDate, t('Date missing','Χωρίς ημερομηνία'))}{d.id === currentId && snapshot?.id === currentId ? t(' · snapshot retained',' · διατήρηση στιγμιοτύπου') : ''}</option>);
  }

  return <main className="treatment-workspace" data-no-translate>
    <header className="treatment-header"><a href="/">← MitoTrace</a><LanguageSelector /><a href={language === 'el' ? '/user-manual-el.html' : '/user-manual.html'} target="_blank" rel="noreferrer">{t('Manual','Εγχειρίδιο')}</a></header>
    <h1>{t('Doctor’s plan & response','Ιατρικό πλάνο και απόκριση')}</h1>
    {examination && <h2>{examination.name} · {displayDate(examination.sampleDate)}</h2>}
    {!loading && !examination && <p role="alert">{t('This saved examination is unavailable. Return to Saved examinations to choose a record.', 'Η αποθηκευμένη εξέταση δεν είναι διαθέσιμη. Επιστρέψτε στις αποθηκευμένες εξετάσεις για επιλογή εγγραφής.')}</p>}
    <p>{t('The diet and supplements prescribed after this examination belong to this visit. Their observed response is reviewed at a later examination, together with actual adherence. Eight or more examinations are supported.', 'Η διατροφή και τα συμπληρώματα που συνταγογραφούνται μετά την εξέταση ανήκουν σε αυτή την επίσκεψη. Η παρατηρούμενη απόκριση εξετάζεται σε μεταγενέστερη εξέταση μαζί με την πραγματική τήρηση. Υποστηρίζονται οκτώ ή περισσότερες εξετάσεις.')}</p>
    {!!linkedPlans.incoming.length && <section className="treatment-card"><h2>{t('Response to the previous diet and supplements','Απόκριση στην προηγούμενη διατροφή και συμπληρώματα')}</h2><p>{t('Review actual intake and diet adherence, then save to produce the report for this examination. This does not create a new prescription.', 'Ελέγξτε την πραγματική λήψη και τήρηση διατροφής και αποθηκεύστε για αναφορά αυτής της εξέτασης. Δεν δημιουργείται νέα συνταγή.')}</p>{linkedPlans.incoming.map(r => <button key={r.id} disabled={busy || loading} onClick={() => reviewPrevious(r)}>{r.data.name} · {t('Review previous plan','Έλεγχος προηγούμενου πλάνου')}</button>)}</section>}
    <p className="treatment-notice">{t('The Natural Doctor and Meetab store catalogue is added to your private library once. Web-label entries are not package-verified: check serving size, formulation and any review notes against your actual product before use. Missing or conflicting amounts are left unknown. Importing products does not prescribe them or add them to a treatment cycle.', 'Ο κατάλογος Natural Doctor και Meetab προστίθεται μία φορά στην ιδιωτική βιβλιοθήκη σας. Οι διαδικτυακές ετικέτες δεν είναι επαληθευμένες με τη συσκευασία: ελέγξτε μερίδα, σύνθεση και σημειώσεις με το πραγματικό προϊόν. Ελλιπείς ή αντικρουόμενες ποσότητες παραμένουν άγνωστες. Η εισαγωγή προϊόντων δεν τα συνταγογραφεί ούτε τα προσθέτει σε κύκλο αγωγής.')}</p>
    <p className="treatment-notice">{t('Label clarifications update untouched imported products once. Manually edited products and historical treatment snapshots are kept unchanged; review those against their package. A serving is the stated quantity of this specific product, not automatically one pill or one full scoop.', 'Οι διευκρινίσεις ενημερώνουν μία φορά τα εισαγόμενα προϊόντα που δεν έχετε επεξεργαστεί. Δικές σας αλλαγές και ιστορικά στιγμιότυπα διατηρούνται· ελέγξτε τα με τη συσκευασία. Μερίδα είναι η δηλωμένη ποσότητα του συγκεκριμένου προϊόντος, όχι αυτόματα ένα χάπι ή μία γεμάτη μεζούρα.')}</p>
    <p>{t('Examination → doctor’s plan → reported intake → follow-up report → next cycle.', 'Εξέταση → ιατρικό πλάνο → καταγεγραμμένη λήψη → αναφορά επανεξέτασης → επόμενος κύκλος.')}</p>
    <p className="treatment-notice">{t('Track the treatment your clinician prescribed. This report describes changes; it cannot measure Krebs-cycle efficiency, prove supplement effectiveness, or recommend dose changes.', 'Καταγράψτε την αγωγή που όρισε ο γιατρός σας. Η αναφορά περιγράφει αλλαγές· δεν μετρά την αποδοτικότητα του κύκλου Krebs, δεν αποδεικνύει αποτελεσματικότητα συμπληρωμάτων και δεν προτείνει αλλαγές δόσης.')}</p>
    <div className="treatment-toolbar"><button disabled={busy || loading || !examination} onClick={() => examination && select(newRecord('plan', { ...emptyPlan(examinationId), name: examination.name }))}>{t('New plan version for this examination','Νέα έκδοση πλάνου για αυτή την εξέταση')}</button><button disabled={busy || loading || !examination} onClick={openDoctorPlan}>{t('Diet & supplements after this examination','Διατροφή και συμπληρώματα μετά από αυτή την εξέταση')}</button><button disabled={busy || loading} onClick={() => select(newRecord('product', emptyProduct()))}>{t('Add supplement','Προσθήκη συμπληρώματος')}</button><button disabled={busy || loading || !plan?.entries.length} onClick={openNutrientTotals}>{t('Total micronutrients','Σύνολο μικροθρεπτικών')}</button><button disabled={busy || loading} onClick={() => void load()}>{t('Reload library','Επαναφόρτωση βιβλιοθήκης')}</button><button disabled={loading || busy || !records.length} onClick={() => download(JSON.stringify({ exportedAt: new Date().toISOString(), records }, null, 2), 'mitotrace-treatment-records.json', 'application/json')}>{t('Export saved records','Εξαγωγή αποθηκευμένων εγγραφών')}</button></div>
    {loading && <p role="status">{t('Loading private records…','Φόρτωση ιδιωτικών εγγραφών…')}</p>}
    {error && <p className="treatment-notice" role="alert">{(TREATMENT_ERRORS[error] || TREATMENT_ERRORS.unavailable)[language === 'el' ? 1 : 0]}</p>}
    {saved && <p role="status">{t('Saved privately.','Αποθηκεύτηκε ιδιωτικά.')}</p>}
    <div className="treatment-layout">
      <aside className="treatment-library"><div className="treatment-toolbar"><button aria-pressed={tab === 'plan'} onClick={showExaminationPrescriptions}>{t('Doctor’s prescriptions after this examination','Συνταγές γιατρού μετά από αυτή την εξέταση')} ({linkedPlans.prescribed.length})</button><button aria-pressed={tab === 'product'} onClick={() => setTab('product')}>{t('Catalogue','Κατάλογος')} ({products.length})</button></div>
        {input(t('Search records','Αναζήτηση εγγραφών'), query, setQuery)}
        {!loading && !visibleRecords.length && <p>{tab === 'product' ? t('No products remain. Add a supplement from its exact package label.', 'Δεν υπάρχουν προϊόντα. Προσθέστε συμπλήρωμα από την ακριβή ετικέτα συσκευασίας.') : t('Save an examination, then start its treatment cycle.', 'Αποθηκεύστε μια εξέταση και ξεκινήστε τον κύκλο αγωγής της.')}</p>}
        {visibleRecords.filter(r => JSON.stringify(r.data).toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a,b) => a.data.name.localeCompare(b.data.name)).map(r => <button className={`treatment-record${r.kind === 'product' ? ' treatment-record-product' : ''}`} key={r.id} aria-pressed={editing?.id === r.id} disabled={busy} onClick={() => select(r)}>{r.kind === 'product' && <SupplementPhoto product={r.data as Supplement} compact />}<span><strong>{r.data.name}</strong><small>{r.kind === 'product' ? `${(r.data as Supplement).brand} · ${(r.data as Supplement).serving} · ${(r.data as Supplement).formula}` : `${displayDate((r.data as TreatmentPlan).baseline?.sampleDate)} → ${(r.data as TreatmentPlan).followup?.sampleDate ? displayDate((r.data as TreatmentPlan).followup?.sampleDate) : t('Awaiting follow-up','Αναμονή επανεξέτασης')}`}</small></span></button>)}
      </aside>
      <div className="treatment-detail">
        {!editing && <section className="treatment-card"><h2>{t('Keep each treatment cycle together','Κρατήστε κάθε κύκλο αγωγής συγκεντρωμένο')}</h2><ol><li>{t('Choose a catalogue product and check its label, or add a missing supplement.', 'Επιλέξτε προϊόν καταλόγου και ελέγξτε την ετικέτα ή προσθέστε συμπλήρωμα που λείπει.')}</li><li>{t('Link the doctor’s plan to its baseline examination.', 'Συνδέστε το ιατρικό πλάνο με την αρχική εξέταση.')}</li><li>{t('Record actual use and dietary adherence before linking the follow-up.', 'Καταγράψτε την πραγματική λήψη και την τήρηση διατροφής πριν συνδέσετε την επανεξέταση.')}</li><li>{t('Review the report with your doctor and start the next cycle.', 'Ελέγξτε την αναφορά με τον γιατρό σας και ξεκινήστε τον επόμενο κύκλο.')}</li></ol></section>}
        {editing && <form className="treatment-card" onSubmit={e => { e.preventDefault(); void save(); }}><fieldset disabled={busy || loading}>
          <h2>{p ? t('Supplement label','Ετικέτα συμπληρώματος') : plan?.baselineId === examinationId ? t('Plan prescribed after this examination','Πλάνο που συνταγογραφήθηκε μετά από αυτή την εξέταση') : t('Previous plan — response at this examination','Προηγούμενο πλάνο — απόκριση σε αυτή την εξέταση')}</h2>
          {p && <>
            <SupplementPhoto product={p} />
            <div className="treatment-grid">{input(t('Product name *','Όνομα προϊόντος *'),p.name,v=>change({name:v}),'text',true)}{input(t('Manufacturer / brand *','Κατασκευαστής / μάρκα *'),p.brand,v=>change({brand:v}),'text',true)}{input(t('Formula version / market / label date *','Έκδοση σύνθεσης / αγορά / ημερομηνία ετικέτας *'),p.formula,v=>change({formula:v}),'text',true)}{input(t('One label serving means (e.g. 2 capsules) *','Μία μερίδα ετικέτας σημαίνει (π.χ. 2 κάψουλες) *'),p.serving,v=>change({serving:v}),'text',true)}</div>
            {area(t('Serving explanation / source','Διευκρίνιση μερίδας / πηγή'),p.servingNotes || '',v=>change({servingNotes:v}))}
            {area(t('Label source: manufacturer URL or label reference *','Πηγή ετικέτας: σύνδεσμος κατασκευαστή ή αναφορά ετικέτας *'),p.source,v=>change({source:v}))}
            <div className="treatment-grid">{input(t('Label checked on','Ημερομηνία ελέγχου ετικέτας'),p.reviewedOn,v=>change({reviewedOn:v}),'date')}<label className="treatment-check"><input type="checkbox" checked={p.verified} onChange={e=>change({verified:e.target.checked})}/>{t('I checked this transcription against the label (not medical approval).','Έλεγξα την καταγραφή με την ετικέτα (όχι ιατρική έγκριση).')}</label></div>
            {!p.verified && <p className="treatment-notice">{t('Not package-verified. Check the original source and review notes before use. Source text stays in its published language; the interface is bilingual.', 'Δεν έχει ελεγχθεί με τη συσκευασία. Ελέγξτε την αρχική πηγή και τις σημειώσεις πριν τη χρήση. Τα κείμενα πηγής διατηρούν τη γλώσσα δημοσίευσης· η διεπαφή είναι δίγλωσση.')}</p>}<h3>{t('Ingredients per label serving','Συστατικά ανά μερίδα ετικέτας')}</h3><p>{t('Use the exact nutrient name, chemical form and amount basis, including elemental amounts where labelled. Leave undisclosed amounts blank. Do not convert IU to mass or infer the composition of a proprietary blend.', 'Χρησιμοποιήστε το ακριβές όνομα, τη χημική μορφή και τη βάση ποσότητας, μαζί με στοιχειακές ποσότητες όπου αναφέρονται. Αφήστε κενές τις άγνωστες ποσότητες. Μη μετατρέπετε IU σε μάζα και μην υποθέτετε τη σύνθεση ιδιόκτητων μιγμάτων.')}</p>
            <p>{t('A blank form means it is not established by the source—not that any form is interchangeable. Ingredient quantities are the labelled nutrient amounts, not the weight of the salt that supplies them. Scoop weights refer to total powder, not individual active ingredients.', 'Κενή μορφή σημαίνει ότι δεν τεκμηριώνεται από την πηγή—όχι ότι όλες οι μορφές είναι ισοδύναμες. Οι ποσότητες αφορούν το δηλωμένο θρεπτικό συστατικό, όχι το βάρος του άλατος. Το βάρος μεζούρας αφορά τη συνολική σκόνη, όχι μεμονωμένα δραστικά συστατικά.')}</p>
            {p.ingredients.map((i,index) => <div className="treatment-entry" key={index}><div className="treatment-grid">{input(t('Ingredient name','Όνομα συστατικού'),i.name,v=>change({ingredients:p.ingredients.map((x,j)=>j===index?{...x,name:v}:x)}),'text',true)}{input(t('Chemical form / amount basis','Χημική μορφή / βάση ποσότητας'),i.form,v=>change({ingredients:p.ingredients.map((x,j)=>j===index?{...x,form:v}:x)}))}<label>{t('Category','Κατηγορία')}<select value={i.category} onChange={e=>change({ingredients:p.ingredients.map((x,j)=>j===index?{...x,category:e.target.value as Ingredient['category']}:x)})}>{INGREDIENT_CATEGORIES.map(c=><option key={c} value={c}>{category(c)}</option>)}</select></label>{input(t('Amount per serving (blank = unknown)','Ποσότητα ανά μερίδα (κενό = άγνωστη)'),i.amount,v=>change({ingredients:p.ingredients.map((x,j)=>j===index?{...x,amount:v}:x)}))}<label>{t('Unit','Μονάδα')}<select value={i.unit} onChange={e=>change({ingredients:p.ingredients.map((x,j)=>j===index?{...x,unit:e.target.value as Ingredient['unit']}:x)})}>{INGREDIENT_UNITS.map(u=><option key={u} value={u}>{u==='other'?t('Other / unspecified','Άλλη / μη καθορισμένη'):u}</option>)}</select></label></div>{i.sourceText && <details><summary>{t('Original source / transcription notes','Αρχική πηγή / σημειώσεις καταγραφής')}</summary><p className="treatment-preserve">{i.sourceText}</p></details>}<button type="button" disabled={p.ingredients.length===1} onClick={()=>change({ingredients:p.ingredients.filter((_,j)=>j!==index)})}>{t('Remove ingredient','Αφαίρεση συστατικού')}</button></div>)}
            <button type="button" onClick={()=>change({ingredients:[...p.ingredients,emptyIngredient()]})}>{t('Add ingredient','Προσθήκη συστατικού')}</button>
            {area(t('Other ingredients, allergens and label cautions','Λοιπά συστατικά, αλλεργιογόνα και προειδοποιήσεις ετικέτας'),p.otherIngredients,v=>change({otherIngredients:v}))}
            <p>{t('Editing this catalogue entry does not alter formulas already saved in treatment cycles. For a new formulation, create a new catalogue entry.', 'Η επεξεργασία δεν αλλάζει συνθέσεις που έχουν ήδη αποθηκευτεί σε κύκλους αγωγής. Για νέα σύνθεση δημιουργήστε νέα εγγραφή καταλόγου.')}</p>
          </>}
          {plan && <>
            {input(t('Cycle name *','Όνομα κύκλου *'),plan.name,v=>change({name:v}),'text',true)}
            <div className="treatment-grid"><label>{t('Baseline examination *','Αρχική εξέταση *')}<select required disabled value={plan.baselineId}><option value="">{t('Choose examination','Επιλέξτε εξέταση')}</option>{examOptions(plan.baselineId,plan.baseline)}</select></label><label>{t('Follow-up examination','Επανεξέταση')}<select value={plan.followupId} onChange={e=>change({followupId:e.target.value})}><option value="">{t('Not yet available','Δεν είναι ακόμη διαθέσιμη')}</option>{examOptions(plan.followupId,plan.followup, plan.baseline?.sampleDate || datasets.find(d => d.id === plan.baselineId)?.sampleDate)}</select></label></div>
            {input(t('Prescribing clinician / consultation reference','Θεράπων γιατρός / αναφορά επίσκεψης'),plan.clinician,v=>change({clinician:v}))}
            {area(t('Doctor-prescribed diet and goals after this examination (free text)','Διατροφή και στόχοι μετά από αυτή την εξέταση (ελεύθερο κείμενο)'),plan.diet,v=>change({diet:v}))}
            {area(t('Diet actually followed: foods, frequency, deviations and dates','Διατροφή που τηρήθηκε: τρόφιμα, συχνότητα, αποκλίσεις και ημερομηνίες'),plan.dietActual,v=>change({dietActual:v}))}
            {area(t('Symptoms, side effects, medication / exercise changes and significant events','Συμπτώματα, ανεπιθύμητες ενέργειες, αλλαγές φαρμάκων / άσκησης και σημαντικά συμβάντα'),plan.events,v=>change({events:v}))}
            <h3>{t('Prescriptions and reported intake','Συνταγογράφηση και καταγεγραμμένη λήψη')}</h3>
            <p>{t('Enter the familiar package unit shown for the selected product: capsules, tablets, scoops, sachets, drops or mL. The app converts it to label servings for ingredient calculations. Actual intake is the average on days taken; days/week records frequency. Blank actual intake means unknown; 0 means none. Split dose changes or pauses into dated, non-overlapping entries.', 'Εισάγετε τη γνώριμη μονάδα συσκευασίας που εμφανίζεται για το προϊόν: κάψουλες, δισκία, μεζούρες, φακελίσκους, σταγόνες ή mL. Η εφαρμογή τη μετατρέπει σε μερίδες ετικέτας για τους υπολογισμούς συστατικών. Η πραγματική λήψη είναι ο μέσος όρος τις ημέρες λήψης· οι ημέρες/εβδομάδα δηλώνουν συχνότητα. Κενή λήψη σημαίνει άγνωστη· 0 σημαίνει καμία. Χωρίστε αλλαγές δόσης ή παύσεις σε χρονολογημένες, μη επικαλυπτόμενες εγγραφές.')}</p>
            {plan.entries.map((e,index)=>{const product=e.product || products.find(x=>x.id===e.productId)?.data; const update=(patch:Partial<typeof e>)=>change({entries:plan.entries.map((x,j)=>j===index?{...x,...patch}:x)}); const basis=entryDoseBasis(e); const choices=treatmentProductChoices(products,e); const searchValue=productSearches[e.lineId] ?? (product ? supplementSearchLabel(product) : ''); const listId=`supplement-options-${index}`; return <div className="treatment-entry" key={e.lineId}><label>{t('Find supplement','Αναζήτηση συμπληρώματος')}<input type="search" required list={listId} autoComplete="off" value={searchValue} placeholder={t('Type a product name, brand or formula','Πληκτρολογήστε προϊόν, μάρκα ή σύνθεση')} aria-invalid={!e.productId} onChange={event=>{const value=event.target.value; setProductSearches(current=>({...current,[e.lineId]:value})); const chosenRecord=findSupplementChoice(choices,value); if (!chosenRecord) { if(e.productId) update({productId:'',product:undefined,doseUnit:'serving',unitsPerServing:'1'}); return; } const nextBasis=supplementDoseBasis(chosenRecord.data); update({productId:chosenRecord.id,product:undefined,doseUnit:nextBasis.unit,unitsPerServing:nextBasis.unitsPerServing}); setProductSearches(current=>{const next={...current};delete next[e.lineId];return next;});}}/><datalist id={listId}>{choices.map(r=><option value={supplementSearchLabel(r.data)} key={r.id}>{r.data.serving}</option>)}</datalist></label>
              {!e.productId && searchValue.trim() && <p className="treatment-choice-help" role="alert">{t('Choose one of the autocomplete suggestions.','Επιλέξτε μία από τις προτάσεις αυτόματης συμπλήρωσης.')}</p>}
              {product && <div className="treatment-notice treatment-serving-notice"><strong>{t('One label serving:','Μία μερίδα ετικέτας:')} {product.serving}</strong><p className="treatment-preserve">{product.servingNotes || t('Serving weight or volume is not additionally recorded. Check the package.','Δεν έχει καταγραφεί επιπλέον βάρος ή όγκος μερίδας. Ελέγξτε τη συσκευασία.')}</p><p>{product.formula}{e.product ? t(' · formula snapshot retained',' · διατήρηση στιγμιοτύπου σύνθεσης'):''}</p></div>}
              <div className={`treatment-plan-product${product?'':' treatment-plan-product-no-photo'}`}>
                {product && <SupplementPhoto product={product} />}
                <div className="treatment-supplement-fields"><p className="treatment-dose-conversion">{t('Dose conversion:', 'Μετατροπή δόσης:')} {basis.unitsPerServing} {doseUnitName(basis.unit, basis.unitsPerServing === 1)} = {t('1 label serving', '1 μερίδα ετικέτας')}</p>{input(`${t('Prescribed','Συνταγογραφημένα')} ${doseUnitName(basis.unit)} / ${t('day','ημέρα')} *`,e.prescribed,v=>update({prescribed:v}),'text',true)}{input(`${t('Actual','Πραγματικά')} ${doseUnitName(basis.unit)} / ${t('day taken','ημέρα λήψης')}`,e.actual,v=>update({actual:v}))}{input(t('Actual days / week (0–7) *','Πραγματικές ημέρες / εβδομάδα (0–7) *'),e.daysPerWeek,v=>update({daysPerWeek:v}),'text',true)}<label>{t('Start date *','Ημερομηνία έναρξης *')}<LocalDateInput required value={e.start} onValueChange={start=>update({start})} onDateBlur={()=>index===0&&checkFirstSupplementDates()} /></label><label>{t('End date (blank = ongoing)','Ημερομηνία λήξης (κενό = συνεχίζεται)')}<LocalDateInput value={e.end} onValueChange={end=>update({end})} onDateBlur={()=>index===0&&checkFirstSupplementDates()} /></label></div>
              </div>
              {area(t('Prescribed schedule, actual-use notes and missed doses','Συχνότητα συνταγής, σημειώσεις λήψης και παραλειπόμενες δόσεις'),e.notes,v=>update({notes:v}))}<button type="button" onClick={()=>change({entries:plan.entries.filter((_,j)=>j!==index)})}>{t('Remove this period','Αφαίρεση περιόδου')}</button>
            </div>;})}
            <button type="button" disabled={!products.length} onClick={addSupplementPeriod}>{t('Add supplement period','Προσθήκη περιόδου συμπληρώματος')}</button>
            {!products.length && <p>{t('Add a supplement to the catalogue first. Diet-only cycles can be saved without supplements.', 'Προσθέστε πρώτα συμπλήρωμα στον κατάλογο. Κύκλοι μόνο με διατροφή αποθηκεύονται χωρίς συμπληρώματα.')}</p>}
            <p>{t('Saving captures the selected examinations and product formulas. Existing snapshots stay unchanged if the source is edited or deleted. Use New plan version for this examination when corrected examination snapshots are needed.', 'Η αποθήκευση κρατά στιγμιότυπα εξετάσεων και συνθέσεων. Παραμένουν αμετάβλητα αν η πηγή αλλάξει ή διαγραφεί. Χρησιμοποιήστε Νέα έκδοση πλάνου για αυτή την εξέταση όταν χρειάζονται διορθωμένα στιγμιότυπα.')}</p>
          </>}
          <div className="treatment-toolbar"><button type="submit">{busy?t('Saving…','Αποθήκευση…'):t('Save privately','Ιδιωτική αποθήκευση')}</button><button type="button" onClick={()=>select(null)}>{t('Close editor','Κλείσιμο επεξεργασίας')}</button>{!!editing.revision&&<button type="button" onClick={()=>void remove()}>{t('Delete record','Διαγραφή εγγραφής')}</button>}</div>
        </fieldset></form>}
        {plan && dirty && <p>{t('Save changes to generate a report from the saved record.', 'Αποθηκεύστε τις αλλαγές για αναφορά από την αποθηκευμένη εγγραφή.')}</p>}
        {plan && !dirty && !plan.followup && !!editing?.revision && <p>{t('Plan saved. After the next examination is saved, reopen this cycle, record actual intake and select that follow-up.', 'Το πλάνο αποθηκεύτηκε. Μετά την αποθήκευση της επόμενης εξέτασης, ανοίξτε τον κύκλο, καταγράψτε την πραγματική λήψη και επιλέξτε την επανεξέταση.')}</p>}
        {report && plan && <><div className="treatment-toolbar"><button onClick={()=>reportRef.current&&download(reportRef.current.innerText,'mitotrace-treatment-report.txt')}>{t('Download report','Λήψη αναφοράς')}</button><a href={`/examinations/${encodeURIComponent(plan.followupId)}/plan`}>{t('Open this follow-up’s diet and supplements','Άνοιγμα διατροφής και συμπληρωμάτων αυτής της επανεξέτασης')}</a></div>
          <article ref={reportRef} className="treatment-card treatment-report"><h2>{t('Treatment follow-up report','Αναφορά επανεξέτασης αγωγής')}</h2><h3>{plan.name}</h3><p>{plan.baseline?.name} ({displayDate(plan.baseline?.sampleDate)}) → {plan.followup?.name} ({displayDate(plan.followup?.sampleDate)})</p>
            <p>{t('Saved examination snapshots:','Αποθηκευμένα στιγμιότυπα εξετάσεων:')} {plan.baseline?.id} · {plan.baseline?.updatedAt || '—'} / {plan.followup?.id} · {plan.followup?.updatedAt || '—'}</p>
            <p className="treatment-notice">{t('Observed changes are not proof of treatment benefit or harm. Metabolite concentrations do not directly measure pathway flux or Krebs-cycle efficiency. Diet, illness, medicines, collection conditions and natural variability can contribute. Do not stop, start or change supplements using this report alone; review it with your clinician.', 'Οι παρατηρούμενες αλλαγές δεν αποδεικνύουν όφελος ή βλάβη από την αγωγή. Οι συγκεντρώσεις μεταβολιτών δεν μετρούν άμεσα τη μεταβολική ροή ή την αποδοτικότητα του κύκλου Krebs. Διατροφή, νόσος, φάρμακα, συνθήκες συλλογής και φυσική διακύμανση μπορεί να συμβάλλουν. Μην αρχίζετε, διακόπτετε ή αλλάζετε συμπληρώματα μόνο βάσει αυτής της αναφοράς· συζητήστε τη με τον γιατρό σας.')}</p>
            <h3>{t('Plan and actual use','Πλάνο και πραγματική τήρηση')}</h3><p>{t('Clinician:','Γιατρός:')} {plan.clinician||'—'}</p><p className="treatment-preserve">{t('Prescribed diet:','Διατροφή συνταγής:')} {plan.diet||'—'}</p><p className="treatment-preserve">{t('Reported diet:','Καταγεγραμμένη διατροφή:')} {plan.dietActual||t('Not recorded','Δεν καταγράφηκε')}</p><p className="treatment-preserve">{t('Symptoms and other changes:','Συμπτώματα και άλλες αλλαγές:')} {plan.events||t('Not recorded','Δεν καταγράφηκε')}</p>
            {plan.entries.map(e=>{const basis=entryDoseBasis(e); return <section className="treatment-entry treatment-report-product" key={e.lineId}>{e.product && <SupplementPhoto product={e.product} />}<h4>{e.product?.name} · {e.product?.brand} · {e.product?.formula}</h4><p>{displayDate(e.start)} → {e.end ? displayDate(e.end) : t('Ongoing','Συνεχίζεται')} · {t('Label serving:','Μερίδα ετικέτας:')} {e.product?.serving}</p><p className="treatment-preserve">{e.product?.servingNotes}</p><p>{t('Prescribed','Συνταγογραφημένα')} {doseUnitName(basis.unit)} / {t('day:','ημέρα:')} {e.prescribed} · {t('Reported','Καταγεγραμμένα')} {doseUnitName(basis.unit)} / {t('day taken:','ημέρα λήψης:')} {e.actual||t('Unknown','Άγνωστο')} · {e.daysPerWeek} {t('days/week','ημέρες/εβδομάδα')}</p><p>{t('Dose conversion:', 'Μετατροπή δόσης:')} {basis.unitsPerServing} {doseUnitName(basis.unit, basis.unitsPerServing === 1)} = {t('1 label serving', '1 μερίδα ετικέτας')}</p><p className="treatment-preserve">{e.notes}</p><p>{t('Formula source:','Πηγή σύνθεσης:')} {e.product?.source} · {displayDate(e.product?.reviewedOn, '—')} · {e.product?.verified?t('Label checked by user','Ετικέτα ελεγμένη από χρήστη'):t('Label not checked','Μη ελεγμένη ετικέτα')}</p><ul>{e.product?.ingredients.map((i,j)=><li key={j}>{i.name} · {i.form||t('Form unspecified','Μη καθορισμένη μορφή')} · {i.amount||t('Unknown amount','Άγνωστη ποσότητα')} {i.unit} / {t('label serving','μερίδα ετικέτας')}</li>)}</ul><p className="treatment-preserve">{t('Other ingredients / cautions:','Λοιπά συστατικά / προειδοποιήσεις:')} {e.product?.otherIngredients||'—'}</p></section>;})}
            <h3>{t('Estimated supplement ingredient exposure','Εκτιμώμενη έκθεση σε συστατικά συμπληρωμάτων')}</h3><p>{t('Supplement amounts only—not absorption, total dietary intake, or a safety assessment. The app converts reported capsules, tablets, scoops, sachets, drops or mL to label servings, then applies frequency over days strictly between the two samples; sample days are excluded because timing is unknown. Unknown amounts remain incomplete. IU, CFU and mL are not converted to mass. Only matching names, specified forms and compatible units are combined; synonyms and different forms require review.', 'Μόνο ποσότητες συμπληρωμάτων—όχι απορρόφηση, συνολική διατροφική πρόσληψη ή αξιολόγηση ασφάλειας. Η εφαρμογή μετατρέπει τις καταγεγραμμένες κάψουλες, δισκία, μεζούρες, φακελίσκους, σταγόνες ή mL σε μερίδες ετικέτας και μετά εφαρμόζει τη συχνότητα στις ημέρες αυστηρά μεταξύ των δύο δειγμάτων· οι ημέρες δειγματοληψίας εξαιρούνται επειδή η ώρα είναι άγνωστη. Άγνωστες ποσότητες παραμένουν ελλιπείς. IU, CFU και mL δεν μετατρέπονται σε μάζα. Συνδυάζονται μόνο ίδια ονόματα, καθορισμένες μορφές και συμβατές μονάδες· συνώνυμα και διαφορετικές μορφές χρειάζονται έλεγχο.')}</p><p>{exposure?.days} {t('days in observation interval','ημέρες στο διάστημα παρατήρησης')} · {exposure?.unknownEntries} {t('periods with unknown intake','περίοδοι με άγνωστη λήψη')}</p>
            {!exposure?.totals.length&&<p>{t('No supplement exposure can be calculated for this interval.', 'Δεν υπολογίζεται έκθεση σε συμπληρώματα για αυτό το διάστημα.')}</p>}
            <div className="treatment-table-scroll"><table><thead><tr><th>{t('Ingredient / form','Συστατικό / μορφή')}</th><th>{t('Category','Κατηγορία')}</th><th>{t('Estimated interval amount','Εκτιμώμενη ποσότητα διαστήματος')}</th><th>{t('Daily interval average','Μέσος όρος ανά ημέρα διαστήματος')}</th><th>{t('Review','Έλεγχος')}</th></tr></thead><tbody>{exposure?.totals.map((r,i)=><tr key={i}><td>{r.name} · {r.form||'—'}<br/>{r.products.join(', ')}</td><td>{category(r.category)}</td><td>{r.unknown?t('Incomplete; known portion: ','Ελλιπές· γνωστό μέρος: '):''}{number(r.total)} {r.unit}</td><td>{!r.unknown&&exposure.days?`${number(r.total/exposure.days)} ${r.unit}`:'—'}</td><td>{r.unverified?t('Unverified label. ','Μη ελεγμένη ετικέτα. '):''}{r.products.length>1?t('Shared ingredient across products; review with pharmacist.','Κοινό συστατικό σε προϊόντα· έλεγχος με φαρμακοποιό.'):t('No safety conclusion','Χωρίς συμπέρασμα ασφάλειας')}</td></tr>)}</tbody></table></div>
            <h3>{t('Examination findings','Ευρήματα εξετάσεων')}</h3><p>{translated(report.quality.label)} · {t('Context recorded','Καταγεγραμμένο πλαίσιο')} {report.quality.completenessScore}%</p><ul>{report.quality.reasons.map(reason=><li key={reason}>{translated(reason)}</li>)}</ul>
            <ul>{['in-range','new-outside','outside','not-comparable','range-review'].map(key=><li key={key}>{transition(key)}: {report.rows.filter(r=>r.transition===key).length}</li>)}</ul>
            <p>{t('Numerical differences require measured values, matching units, specimen type, method and urine normalisation when relevant. Range transitions require unchanged recorded laboratory limits. A return within range is not proof of clinical improvement.', 'Οι αριθμητικές διαφορές απαιτούν μετρημένες τιμές, ίδιες μονάδες, τύπο δείγματος, μέθοδο και κανονικοποίηση ούρων όπου χρειάζεται. Οι μεταβάσεις εύρους απαιτούν αμετάβλητα καταγεγραμμένα εργαστηριακά όρια. Επιστροφή εντός εύρους δεν αποδεικνύει κλινική βελτίωση.')}</p>
            <div className="treatment-table-scroll"><table><thead><tr><th>{t('Marker','Δείκτης')}</th><th>{t('Baseline / lab limits','Αρχική / εργαστηριακά όρια')}</th><th>{t('Follow-up / lab limits','Επανεξέταση / εργαστηριακά όρια')}</th><th>{t('Difference','Διαφορά')}</th><th>{t('Finding','Εύρημα')}</th></tr></thead><tbody>{report.rows.map(r=><tr key={r.id}><th scope="row">{translated(r.name)}</th><td>{resultLabel(r.left)}<br/>{range(r.left)}</td><td>{resultLabel(r.right)}<br/>{range(r.right)}</td><td>{r.delta===null?'—':`${number(r.delta)} ${r.left?.unit}`}{r.percent===null?'':` (${number(r.percent)}%)`}</td><td>{transition(r.transition)}</td></tr>)}</tbody></table></div>
            <h3>{t('Questions for the next consultation','Ερωτήματα για την επόμενη επίσκεψη')}</h3><ul><li>{t('Review new or persistent out-of-range results and changes in symptoms with the clinician.', 'Ελέγξτε νέα ή επίμονα αποτελέσματα εκτός ορίων και αλλαγές συμπτωμάτων με τον γιατρό.')}</li><li>{t('Check label accuracy, overlapping ingredients, medication interactions and actual adherence. No interaction or upper-limit screening has been performed.', 'Ελέγξτε ακρίβεια ετικέτας, κοινά συστατικά, αλληλεπιδράσεις φαρμάκων και τήρηση. Δεν έχει εκτελεστεί έλεγχος αλληλεπιδράσεων ή ανώτατων ορίων.')}</li><li>{t('Agree the next diet, supplement schedule and examination timing with the clinician; record them in a new cycle.', 'Συμφωνήστε με τον γιατρό την επόμενη διατροφή, λήψη συμπληρωμάτων και χρόνο εξέτασης· καταγράψτε τα σε νέο κύκλο.')}</li></ul>
            <p>{t('Sources for report limitations:','Πηγές για τους περιορισμούς αναφοράς:')} <a href="https://ods.od.nih.gov/factsheets/WYNTK-Consumer/" target="_blank" rel="noreferrer">NIH ODS — Dietary supplements</a> · <a href="https://www.nature.com/articles/s41598-019-50183-3" target="_blank" rel="noreferrer">Scientific Reports (2019) — Metabolite concentrations and flux</a></p>
          </article></>}
      </div>
    </div>
    {nutrientTotalsOpen && totalsPlan && nutrientTotals && <ModalDrawer labelledBy="nutrient-totals-title" onClose={() => setNutrientTotalsOpen(false)}>
      <section className="treatment-totals-drawer">
        <header className="drawer-header"><div><span className="section-kicker">{t('Supplement intake review','Έλεγχος λήψης συμπληρωμάτων')}</span><h2 id="nutrient-totals-title">{t('Total micronutrients','Σύνολο μικροθρεπτικών')}</h2><p>{t('Combined label amounts from the supplements active on the selected regimen date.', 'Συνδυασμένες ποσότητες ετικέτας από τα συμπληρώματα που είναι ενεργά στην επιλεγμένη ημερομηνία αγωγής.')}</p></div><button className="icon-button" type="button" onClick={() => setNutrientTotalsOpen(false)} aria-label={t('Close total micronutrients','Κλείσιμο συνόλου μικροθρεπτικών')}>×</button></header>
        <div className="treatment-totals-body">
          <div className="treatment-totals-tools"><label>{t('Regimen date','Ημερομηνία αγωγής')}<LocalDateInput value={nutrientTotalsDate} onValueChange={setNutrientTotalsDate} /></label><label>{t('Find a substance','Αναζήτηση ουσίας')}<input type="search" list="nutrient-total-options" autoComplete="off" value={nutrientSearch} placeholder={t('Type a vitamin, mineral, amino acid or product','Πληκτρολογήστε βιταμίνη, μέταλλο, αμινοξύ ή προϊόν')} onChange={event => setNutrientSearch(event.target.value)} /><datalist id="nutrient-total-options">{[...new Set(nutrientTotals.totals.map(row => row.name))].map(name => <option value={name} key={name} />)}</datalist></label></div>
          <p><strong>{nutrientTotals.activeEntries}</strong> {t('active supplement periods on this date','ενεργές περίοδοι συμπληρωμάτων αυτή την ημερομηνία')}.</p>
          <p className="treatment-notice">{t('These are supplement-label amounts, not absorption, total dietary intake or a safety assessment. Prescribed totals use the prescribed amount per day. Reported actual totals are calendar-day averages using actual intake and actual days/week. Vitamin aliases use familiar names such as Vitamin B3, while the recorded chemical form remains visible. Matching vitamins are combined only when their forms and units are compatible; different forms stay in adjacent rows. Label sub-rows explicitly included in a parent nutrient total are not counted again. Vitamin D mass is converted using 1 mcg = 40 IU. NRV means Nutrient Reference Value. NRV coverage is the prescribed amount per day divided by the EU adult NRV and is rounded to one decimal place. EU adult NRVs are standardized food-label reference values, not personal prescriptions, treatment targets or upper limits.', 'Πρόκειται για ποσότητες ετικέτας συμπληρωμάτων, όχι για απορρόφηση, συνολική διατροφική πρόσληψη ή αξιολόγηση ασφάλειας. Τα συνταγογραφημένα σύνολα χρησιμοποιούν τη συνταγογραφημένη ποσότητα ανά ημέρα. Τα πραγματικά σύνολα είναι μέσοι όροι ανά ημερολογιακή ημέρα με βάση την πραγματική λήψη και τις πραγματικές ημέρες/εβδομάδα. Τα συνώνυμα βιταμινών εμφανίζονται με γνώριμα ονόματα, όπως Βιταμίνη B3, ενώ η καταγεγραμμένη χημική μορφή παραμένει ορατή. Οι βιταμίνες συνδυάζονται μόνο όταν οι μορφές και οι μονάδες τους είναι συμβατές· διαφορετικές μορφές παραμένουν σε διαδοχικές γραμμές. Υπογραμμές ετικέτας που περιλαμβάνονται ρητά σε συνολικό γονικό θρεπτικό συστατικό δεν υπολογίζονται ξανά. Η μάζα βιταμίνης D μετατρέπεται με 1 mcg = 40 IU. VNR σημαίνει Τιμή Αναφοράς Θρεπτικών Συστατικών. Η κάλυψη VNR είναι η συνταγογραφημένη ποσότητα ανά ημέρα διαιρεμένη με την ΕΕ VNR ενηλίκων και στρογγυλοποιείται σε ένα δεκαδικό ψηφίο. Οι ΕΕ VNR ενηλίκων είναι τυποποιημένες τιμές αναφοράς για επισήμανση τροφίμων, όχι προσωπικές συνταγές, θεραπευτικοί στόχοι ή ανώτατα όρια.')}</p>
          <p className="treatment-totals-sources">{t('Reference sources:','Πηγές αναφοράς:')} <a href="https://ods.od.nih.gov/factsheets/Niacin-HealthProfessional/" target="_blank" rel="noreferrer">NIH ODS — Niacin (Vitamin B3)</a> · <a href="https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/" target="_blank" rel="noreferrer">NIH ODS — Vitamin D</a> · <a href="https://eur-lex.europa.eu/legal-content/en/TXT/PDF/?uri=CELEX%3A32011R1169" target="_blank" rel="noreferrer">EU Regulation 1169/2011, Annex XIII</a></p>
          {!!nutrientTotals.unknownProducts && <p role="alert">{t('Some active supplement records are incomplete, so their substances cannot be listed.', 'Ορισμένες ενεργές εγγραφές συμπληρωμάτων είναι ελλιπείς, επομένως οι ουσίες τους δεν μπορούν να εμφανιστούν.')}</p>}
          {!nutrientTotals.totals.length ? <p>{t('No supplement substances are available for this date.', 'Δεν υπάρχουν διαθέσιμες ουσίες συμπληρωμάτων για αυτή την ημερομηνία.')}</p> : !visibleNutrientTotals.length ? <p role="status">{t('No substances match this search.', 'Καμία ουσία δεν αντιστοιχεί στην αναζήτηση.')}</p> : <><p className="treatment-totals-count" role="status">{t('Showing','Εμφάνιση')} {visibleNutrientTotals.length} {t('of','από')} {nutrientTotals.totals.length}</p><div className="treatment-table-scroll"><table><thead><tr><th>{t('Substance / recorded forms','Ουσία / καταγεγραμμένες μορφές')}</th><th>{t('Products','Προϊόντα')}</th><th>{t('Prescribed amount / day','Συνταγογραφημένη ποσότητα / ημέρα')}</th><th>{t('Reported actual average / day','Καταγεγραμμένος πραγματικός μέσος όρος / ημέρα')}</th><th>{t('EU adult NRV coverage (prescribed)','Κάλυψη ΕΕ VNR ενηλίκων (συνταγογραφημένη)')}</th><th>{t('Review','Έλεγχος')}</th></tr></thead><tbody>{visibleNutrientTotals.map((row, index) => { const coverage = euAdultNrvCoverage(row.name, row.prescribedTotal, row.unit); return <tr key={`${row.name}-${row.unit}-${index}`}><th scope="row">{row.name}<br/><small>{category(row.category)} · {row.forms.length ? row.forms.join(', ') : t('Form unspecified','Μη καθορισμένη μορφή')}</small></th><td><ul className="treatment-product-list">{row.products.map(product => <li key={product}>{product}</li>)}</ul></td><td>{row.prescribedUnknown ? t('Incomplete; known portion: ','Ελλιπές· γνωστό μέρος: ') : ''}{number(row.prescribedTotal)} {row.unit}</td><td>{row.actualUnknown ? t('Incomplete; known portion: ','Ελλιπές· γνωστό μέρος: ') : ''}{number(row.actualDailyAverage)} {row.unit}</td><td>{coverage === null ? t('No EU adult NRV','Δεν υπάρχει ΕΕ VNR ενηλίκων') : <>{row.prescribedUnknown ? t('Incomplete; known coverage: ','Ελλιπές· γνωστή κάλυψη: ') : ''}{percentage(coverage)}%</>}</td><td>{row.unverified ? t('Unverified label. ','Μη ελεγμένη ετικέτα. ') : ''}{row.products.length > 1 ? t('Combined across products. ','Συνδυασμός μεταξύ προϊόντων. ') : ''}{t('No interaction or upper-limit check.','Δεν έγινε έλεγχος αλληλεπιδράσεων ή ανώτατων ορίων.')}</td></tr>; })}</tbody></table></div></>}
        </div>
      </section>
    </ModalDrawer>}
    <p>{t('Your catalogue, plans and snapshots are private to your signed-in account. Downloads are unencrypted; share them carefully. Unsaved edits are not retained after leaving. Existing examination exports do not include this separate treatment library; use Export saved records.', 'Ο κατάλογος, τα πλάνα και τα στιγμιότυπα είναι ιδιωτικά στον λογαριασμό σας. Οι λήψεις δεν κρυπτογραφούνται· κοινοποιήστε προσεκτικά. Μη αποθηκευμένες αλλαγές χάνονται κατά την αποχώρηση. Οι εξαγωγές εξετάσεων δεν περιλαμβάνουν αυτή τη χωριστή βιβλιοθήκη· επιλέξτε Εξαγωγή αποθηκευμένων εγγραφών.')}</p>
  </main>;
}
