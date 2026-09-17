import { METABOLITES, measuredNumericValue, measurementStatus, parseLocalizedNumber, type DatasetPayload } from './metabolism';
import { comparisonQuality, historyContextIssues } from './longitudinal';
import { validSampleDate } from './examination-validation';
import { getSupplementPhoto } from './supplement-photos';

export const INGREDIENT_CATEGORIES = ['vitamin', 'mineral', 'lipid', 'amino-acid', 'botanical', 'other'] as const;
export const INGREDIENT_UNITS = ['mg', 'g', 'mcg', 'IU', 'CFU', 'mL', 'other'] as const;
export type Ingredient = { name: string; form: string; category: typeof INGREDIENT_CATEGORIES[number]; amount: string; unit: typeof INGREDIENT_UNITS[number]; sourceText?: string };
export type Supplement = { name: string; brand: string; formula: string; serving: string; servingNotes?: string; source: string; reviewedOn: string; verified: boolean; ingredients: Ingredient[]; otherIngredients: string; photoKey?: string };
export const DOSE_UNITS = ['capsule', 'tablet', 'scoop', 'sachet', 'drop', 'mL', 'serving'] as const;
export type DoseUnit = typeof DOSE_UNITS[number];
export type TreatmentEntry = { lineId: string; productId: string; product?: Supplement; prescribed: string; actual: string; doseUnit?: DoseUnit; unitsPerServing?: string; daysPerWeek: string; start: string; end: string; notes: string };
export type TreatmentPlan = { name: string; baselineId: string; followupId: string; clinician: string; diet: string; dietActual: string; events: string; entries: TreatmentEntry[]; baseline?: DatasetPayload; followup?: DatasetPayload };
export type TreatmentRecord<T = Supplement | TreatmentPlan> = { id: string; kind: 'product' | 'plan'; revision: number; data: T };

export function treatmentExaminationChoices(datasets: DatasetPayload[], currentId: string, snapshot?: DatasetPayload) {
  if (!snapshot || snapshot.id !== currentId) return [...datasets];
  const choices = datasets.map(d => d.id === currentId ? snapshot : d);
  if (!choices.some(d => d.id === currentId)) choices.push(snapshot);
  return choices;
}
export function treatmentProductChoices(products: TreatmentRecord<Supplement>[], entry: TreatmentEntry) {
  if (!entry.product) return [...products];
  const choices = products.map(p => p.id === entry.productId ? { ...p, data: entry.product! } : p);
  if (!choices.some(p => p.id === entry.productId)) choices.push({ id: entry.productId, kind: 'product', revision: 0, data: entry.product });
  return choices;
}
export function supplementSearchLabel(product: Pick<Supplement, 'name' | 'brand' | 'formula'>) {
  return `${product.name} · ${product.brand} · ${product.formula}`;
}
export function findSupplementChoice<T extends { data: Supplement }>(choices: T[], query: string): T | undefined {
  const wanted = query.normalize('NFC').trim().toLocaleLowerCase();
  if (!wanted) return undefined;
  return choices.find(choice => supplementSearchLabel(choice.data).normalize('NFC').trim().toLocaleLowerCase() === wanted);
}
export function supplementDoseBasis(product?: Pick<Supplement, 'serving'>): { unit: DoseUnit; unitsPerServing: string } {
  const serving = product?.serving.trim().toLowerCase() ?? '';
  const fraction = serving.match(/(?:^|:)\s*(\d+)\s*\/\s*(\d+)\s+(scoops?)/);
  if (fraction) return { unit: 'scoop', unitsPerServing: String(Number(fraction[1]) / Number(fraction[2])) };
  const liquid = serving.match(/(?:^|:)\s*(\d+(?:[.,]\d+)?)\s*ml\b/);
  if (liquid) return { unit: 'mL', unitsPerServing: liquid[1].replace(',', '.') };
  const count = serving.match(/(?:^|:)\s*(\d+(?:[.,]\d+)?)\s+(softgel\s+capsules?|capsules?|tablets?|scoops?|sachets?|drops?)\b/);
  if (!count) return { unit: 'serving', unitsPerServing: '1' };
  const word = count[2];
  const unit: DoseUnit = word.includes('capsule') ? 'capsule' : word.includes('tablet') ? 'tablet' : word.includes('scoop') ? 'scoop' : word.includes('sachet') ? 'sachet' : 'drop';
  return { unit, unitsPerServing: count[1].replace(',', '.') };
}
export function entryDoseBasis(entry: TreatmentEntry) {
  const unit = entry.doseUnit && (DOSE_UNITS as readonly string[]).includes(entry.doseUnit) ? entry.doseUnit : 'serving';
  const unitsPerServing = amount(entry.unitsPerServing ?? '1');
  return { unit, unitsPerServing: unitsPerServing && unitsPerServing > 0 ? unitsPerServing : 1 };
}
export function doseAsLabelServings(value: string, entry: TreatmentEntry) {
  const dose = amount(value);
  return dose === null ? null : dose / entryDoseBasis(entry).unitsPerServing;
}
export function defaultSupplementStart(entries: Pick<TreatmentEntry, 'start'>[], baselineDate = '') {
  return entries[0]?.start || baselineDate;
}
export function defaultSupplementEnd(entries: Pick<TreatmentEntry, 'end'>[]) {
  return entries[0]?.end ?? '';
}
export type SupplementPeriodDateIssue = 'start-required' | 'start-before-baseline' | 'start-on-or-after-followup' | 'end-invalid' | 'end-before-start';
export function supplementPeriodDateIssue(entry: Pick<TreatmentEntry, 'start' | 'end'>, baselineDate = '', followupDate = ''): SupplementPeriodDateIssue | null {
  if (!validSampleDate(entry.start)) return 'start-required';
  if (validSampleDate(baselineDate) && entry.start < baselineDate) return 'start-before-baseline';
  if (validSampleDate(followupDate) && entry.start >= followupDate) return 'start-on-or-after-followup';
  if (entry.end && !validSampleDate(entry.end)) return 'end-invalid';
  if (entry.end && entry.end < entry.start) return 'end-before-start';
  return null;
}
export const TREATMENT_ERRORS: Record<string, [string, string]> = {
  invalid: ['Review required fields, ingredient categories and units.', 'Ελέγξτε τα υποχρεωτικά πεδία, τις κατηγορίες και τις μονάδες συστατικών.'],
  number: ['Amounts must be non-negative numbers. Blank means unknown, not zero.', 'Οι ποσότητες πρέπει να είναι μη αρνητικοί αριθμοί. Το κενό σημαίνει άγνωστο, όχι μηδέν.'],
  date: ['Use valid dates. Treatment must start on or after the baseline and before follow-up; the end cannot precede the start.', 'Χρησιμοποιήστε έγκυρες ημερομηνίες. Η αγωγή αρχίζει από την αρχική εξέταση και πριν την επανεξέταση· η λήξη δεν προηγείται της έναρξης.'],
  exams: ['Choose a saved baseline and a different, later follow-up examination.', 'Επιλέξτε αποθηκευμένη αρχική εξέταση και διαφορετική, μεταγενέστερη επανεξέταση.'],
  product: ['A selected supplement is unavailable. Reload the catalogue and select it again.', 'Ένα επιλεγμένο συμπλήρωμα δεν είναι διαθέσιμο. Φορτώστε ξανά τον κατάλογο και επιλέξτε το.'],
  choice: ['Choose each supplement from an autocomplete suggestion before saving.', 'Επιλέξτε κάθε συμπλήρωμα από πρόταση αυτόματης συμπλήρωσης πριν την αποθήκευση.'],
  conflict: ['This record changed in another tab. Your edits are retained; reload before reconciling and saving.', 'Η εγγραφή άλλαξε σε άλλη καρτέλα. Οι αλλαγές σας διατηρούνται· φορτώστε ξανά πριν τις ελέγξετε και αποθηκεύσετε.'],
  unavailable: ['The private treatment store is unavailable. Your unsaved input is retained; try again.', 'Η ιδιωτική αποθήκευση αγωγής δεν είναι διαθέσιμη. Τα μη αποθηκευμένα στοιχεία διατηρούνται· δοκιμάστε ξανά.'],
  signin: ['Sign in to access your private treatment records.', 'Συνδεθείτε για πρόσβαση στις ιδιωτικές εγγραφές αγωγής.'],
  large: ['This record is too large. Shorten the notes or split the entries.', 'Η εγγραφή είναι πολύ μεγάλη. Συντομεύστε τις σημειώσεις ή χωρίστε τις καταχωρίσεις.'],
  overlap: ['The same product has overlapping treatment periods. Split dose changes into non-overlapping periods.', 'Το ίδιο προϊόν έχει επικαλυπτόμενες περιόδους αγωγής. Χωρίστε τις αλλαγές δόσης σε μη επικαλυπτόμενες περιόδους.'],
};
function fail(code: string): never { throw new Error(code); }
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) fail('invalid'); return v as Record<string, unknown>; }
function str(v: unknown, required = false, max = 4000) { if (typeof v !== 'string' || v.length > max || (required && !v.trim())) fail('invalid'); return v.trim(); }
export function amount(v: string): number | null {
  if (!v.trim()) return null;
  if (!/^\d+(?:[.,]\d+)?$/.test(v.trim())) fail('number');
  const n = parseLocalizedNumber(v); if (n === null || !Number.isFinite(n) || n < 0 || n > 1e12) fail('number'); return n;
}
export function validateSupplement(value: unknown): Supplement {
  const p = object(value);
  if (typeof p.verified !== 'boolean' || !Array.isArray(p.ingredients) || !p.ingredients.length || p.ingredients.length > 100) fail('invalid');
  const reviewedOn = str(p.reviewedOn); if (reviewedOn && !validSampleDate(reviewedOn)) fail('date');
  const source = str(p.source, true); if (p.verified && !reviewedOn) fail('date');
  const result: Supplement = { name: str(p.name, true, 160), brand: str(p.brand, true, 160), formula: str(p.formula, true, 160), serving: str(p.serving, true, 160), source, reviewedOn, verified: p.verified,
    ...(p.servingNotes === undefined ? {} : { servingNotes: str(p.servingNotes) }), otherIngredients: str(p.otherIngredients), ingredients: p.ingredients.map((v) => {
      const i = object(v); const a = str(i.amount); amount(a);
      if (!(INGREDIENT_CATEGORIES as readonly unknown[]).includes(i.category) || !(INGREDIENT_UNITS as readonly unknown[]).includes(i.unit)) fail('invalid');
      return { name: str(i.name, true, 160), form: str(i.form, false, 160), category: i.category as Ingredient['category'], unit: i.unit as Ingredient['unit'], amount: a, ...(i.sourceText === undefined ? {} : { sourceText: str(i.sourceText, false, 1500) }) };
    }) };
  const keys = result.ingredients.map(i => JSON.stringify([keyText(i.name), keyText(i.form), i.category, ['mg','g','mcg'].includes(i.unit) ? 'mass' : i.unit]));
  if (new Set(keys).size !== keys.length) fail('invalid');
  if (p.photoKey !== undefined) {
    const photoKey = str(p.photoKey, false, 100);
    if (getSupplementPhoto({ ...result, photoKey })) result.photoKey = photoKey;
  }
  return result;
}
export function validatePlan(value: unknown): TreatmentPlan {
  const p = object(value); if (!Array.isArray(p.entries) || p.entries.length > 100) fail('invalid');
  const entries: TreatmentEntry[] = p.entries.map(v => {
    const e = object(v); const prescribed = str(e.prescribed); const actual = str(e.actual); const daysPerWeek = str(e.daysPerWeek);
    if (amount(prescribed) === null) fail('number'); amount(actual);
    const doseUnit = e.doseUnit === undefined ? 'serving' : str(e.doseUnit, true, 20) as DoseUnit;
    if (!(DOSE_UNITS as readonly string[]).includes(doseUnit)) fail('invalid');
    const unitsPerServing = e.unitsPerServing === undefined ? '1' : str(e.unitsPerServing, true, 30);
    const basis = amount(unitsPerServing); if (basis === null || basis <= 0) fail('number');
    const days = amount(daysPerWeek); if (days === null || days > 7) fail('number');
    const start = str(e.start, true); const end = str(e.end);
    if (!validSampleDate(start) || (end && (!validSampleDate(end) || end < start))) fail('date');
    return { lineId: str(e.lineId, true, 100), productId: str(e.productId, true, 100), prescribed, actual, doseUnit, unitsPerServing, daysPerWeek, start, end, notes: str(e.notes) };
  });
  if (new Set(entries.map(e => e.lineId)).size !== entries.length) fail('invalid');
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    const a = entries[i], b = entries[j];
    if (a.productId === b.productId && a.start <= (b.end || '9999-12-31') && b.start <= (a.end || '9999-12-31')) fail('overlap');
  }
  return { name: str(p.name, true, 160), baselineId: str(p.baselineId, true, 100), followupId: str(p.followupId, false, 100), clinician: str(p.clinician), diet: str(p.diet), dietActual: str(p.dietActual), events: str(p.events), entries };
}
export function validatePlanDates(p: TreatmentPlan) {
  if (!p.baseline || !validSampleDate(p.baseline.sampleDate)) fail('exams');
  if (p.followupId && (!p.followup || !validSampleDate(p.followup.sampleDate) || p.baselineId === p.followupId || p.followup.sampleDate <= p.baseline.sampleDate)) fail('exams');
  if (p.entries.some(e => e.start < p.baseline!.sampleDate || (p.followup && e.start >= p.followup.sampleDate))) fail('date');
}
const day = (date: string) => Date.parse(date + 'T00:00:00Z') / 86400000;
const keyText = (s: string) => s.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
export const VITAMIN_D_IU_PER_MCG = 40;

function optionalAmount(value: string) {
  try { return amount(value); } catch { return null; }
}

const COMMON_VITAMIN_NAMES: Record<string, string> = {
  thiamin: 'Vitamin B1', thiamine: 'Vitamin B1', 'vitamin b1': 'Vitamin B1', riboflavin: 'Vitamin B2', 'vitamin b2': 'Vitamin B2',
  niacin: 'Vitamin B3', niacinamide: 'Vitamin B3', nicotinamide: 'Vitamin B3', 'nicotinic acid': 'Vitamin B3', 'vitamin b3': 'Vitamin B3',
  'pantothenic acid': 'Vitamin B5', 'vitamin b5': 'Vitamin B5', pyridoxine: 'Vitamin B6', pyridoxal: 'Vitamin B6', 'vitamin b6': 'Vitamin B6',
  biotin: 'Vitamin B7', 'vitamin b7': 'Vitamin B7', folate: 'Vitamin B9', 'folic acid': 'Vitamin B9', methylfolate: 'Vitamin B9', 'vitamin b9': 'Vitamin B9',
  cobalamin: 'Vitamin B12', cyanocobalamin: 'Vitamin B12', methylcobalamin: 'Vitamin B12', 'vitamin b12': 'Vitamin B12',
  'ascorbic acid': 'Vitamin C', 'vitamin c': 'Vitamin C', cholecalciferol: 'Vitamin D3', 'vitamin d3': 'Vitamin D3',
  ergocalciferol: 'Vitamin D2', 'vitamin d2': 'Vitamin D2', 'vitamin d': 'Vitamin D', 'alpha-tocopherol': 'Vitamin E',
  'd-alpha-tocopherol': 'Vitamin E', 'vitamin e': 'Vitamin E', phylloquinone: 'Vitamin K1', 'vitamin k1': 'Vitamin K1',
  menaquinone: 'Vitamin K2', 'vitamin k2': 'Vitamin K2', 'vitamin k': 'Vitamin K', retinol: 'Vitamin A', 'vitamin a': 'Vitamin A',
};

function commonVitaminName(ingredient: Pick<Ingredient, 'name' | 'category'>) {
  return ingredient.category === 'vitamin' ? COMMON_VITAMIN_NAMES[keyText(ingredient.name)] ?? ingredient.name.trim() : ingredient.name.trim();
}

function vitaminForm(name: string, ingredient: Pick<Ingredient, 'name' | 'form'>) {
  const originalName = keyText(ingredient.name);
  const recordedForm = ingredient.form.trim();
  const evidence = keyText(`${ingredient.name} ${recordedForm}`);
  if (name === 'Vitamin B3') {
    if (evidence.includes('nicotinamide riboside')) return 'Nicotinamide riboside';
    if ((evidence.includes('nicotinamide') || evidence.includes('niacinamide')) && evidence.includes('nicotinic acid')) return 'Nicotinamide + nicotinic acid';
    if (evidence.includes('nicotinamide') || evidence.includes('niacinamide')) return 'Nicotinamide (niacinamide)';
    if (evidence.includes('nicotinic acid')) return 'Nicotinic acid';
  }
  if (name === 'Vitamin D3' && evidence.includes('cholecalciferol')) return 'Cholecalciferol';
  if (name === 'Vitamin D2' && evidence.includes('ergocalciferol')) return 'Ergocalciferol';
  if (name === 'Vitamin K2' && /menaquinone[- ]?(?:7|mk[- ]?7)|\bmk[- ]?7\b/.test(evidence)) return 'Menaquinone-7 (MK-7)';
  if (recordedForm && keyText(recordedForm) !== keyText(name) && keyText(recordedForm) !== originalName) return recordedForm.replace(/^as\s+/i, '').trim();
  return originalName !== keyText(name) ? ingredient.name.trim() : '';
}

export function normalizedIngredientIdentity(ingredient: Pick<Ingredient, 'name' | 'form' | 'category' | 'sourceText'>) {
  const name = commonVitaminName(ingredient);
  const form = ingredient.category === 'vitamin' ? vitaminForm(name, ingredient) : ingredient.form.trim();
  const componentText = `${ingredient.form} ${ingredient.sourceText ?? ''}`;
  const includedInParent = keyText(componentText).includes('component amount, not additional to parent total') || /^\s*-\s*of which\b/i.test(ingredient.sourceText ?? '');
  return { name, form, formKey: keyText(form), includedInParent };
}

const vitaminDName = (name: string) => ['vitamin d', 'vitamin d2', 'vitamin d3', 'cholecalciferol', 'ergocalciferol'].includes(keyText(name));

/** Normalises compatible label quantities before totals are combined.
 *  Vitamin D mass uses the established 1 mcg = 40 IU conversion; other mass
 *  quantities retain the existing mg basis because IU factors are substance-specific.
 */
export function normalizedIngredientQuantity(ingredient: Pick<Ingredient, 'name' | 'amount' | 'unit'>) {
  const value = optionalAmount(ingredient.amount);
  const isMass = ['g', 'mg', 'mcg'].includes(ingredient.unit);
  if (vitaminDName(ingredient.name) && isMass) {
    const micrograms = value === null ? null : value * (ingredient.unit === 'g' ? 1_000_000 : ingredient.unit === 'mg' ? 1_000 : 1);
    return { amount: micrograms === null ? null : micrograms * VITAMIN_D_IU_PER_MCG, unit: 'IU' as const };
  }
  return {
    amount: value === null ? null : value * (ingredient.unit === 'g' ? 1000 : ingredient.unit === 'mcg' ? 0.001 : 1),
    unit: (isMass ? 'mg' : ingredient.unit) as Ingredient['unit'],
  };
}

const EU_ADULT_NRV: Record<string, string> = {
  'vitamin a': '800 mcg', 'vitamin d': '5 mcg (200 IU)', 'vitamin d2': '5 mcg (200 IU)', 'vitamin d3': '5 mcg (200 IU)',
  'vitamin e': '12 mg', 'vitamin k': '75 mcg', 'vitamin k2': '75 mcg', 'vitamin c': '80 mg',
  'vitamin b1': '1.1 mg', thiamin: '1.1 mg', thiamine: '1.1 mg', 'vitamin b2': '1.4 mg', riboflavin: '1.4 mg',
  'vitamin b3': '16 mg NE', niacin: '16 mg NE', 'nicotinic acid': '16 mg NE', nicotinamide: '16 mg NE',
  'vitamin b5': '6 mg', 'pantothenic acid': '6 mg', 'vitamin b6': '1.4 mg', 'folic acid': '200 mcg', folate: '200 mcg', 'vitamin b9': '200 mcg',
  'vitamin b12': '2.5 mcg', biotin: '50 mcg', 'vitamin b7': '50 mcg', potassium: '2000 mg', chloride: '800 mg', calcium: '800 mg',
  phosphorus: '700 mg', magnesium: '375 mg', iron: '14 mg', zinc: '10 mg', copper: '1 mg', manganese: '2 mg',
  fluoride: '3.5 mg', selenium: '55 mcg', chromium: '40 mcg', molybdenum: '50 mcg', iodine: '150 mcg',
};

/** EU adult nutrient reference value used for food labelling (Regulation 1169/2011, Annex XIII).
 *  This is a display reference, not a personalised recommendation or upper limit.
 */
export function euAdultNutrientReference(name: string) { return EU_ADULT_NRV[keyText(name)] ?? null; }

/** Returns the prescribed label amount as a percentage of the EU adult NRV.
 *  The input amount must use the same normalized unit used by plan totals.
 *  NRVs without a compatible mass or IU basis remain unavailable.
 */
export function euAdultNrvCoverage(name: string, amountValue: number, amountUnit: string) {
  const reference = euAdultNutrientReference(name);
  if (!reference || !Number.isFinite(amountValue) || amountValue < 0) return null;
  const normalizedUnit = amountUnit.trim().toLowerCase();
  let referenceAmount: number | null = null;
  if (normalizedUnit === 'iu') {
    const iu = reference.match(/\(([0-9.]+)\s*IU\)/i);
    referenceAmount = iu ? Number(iu[1]) : null;
  } else if (['g', 'mg', 'mcg'].includes(normalizedUnit)) {
    const mass = reference.match(/^([0-9.]+)\s*(g|mg|mcg)\b/i);
    if (mass) {
      const value = Number(mass[1]);
      const unit = mass[2].toLowerCase();
      const referenceMg = value * (unit === 'g' ? 1000 : unit === 'mcg' ? 0.001 : 1);
      referenceAmount = referenceMg * (normalizedUnit === 'g' ? 0.001 : normalizedUnit === 'mcg' ? 1000 : 1);
    }
  }
  return referenceAmount && referenceAmount > 0 ? amountValue / referenceAmount * 100 : null;
}

export function ingredientExposure(plan: TreatmentPlan) {
  const totals = new Map<string, { name: string; form: string; category: string; unit: string; total: number; products: string[]; unknown: boolean; unverified: boolean }>();
  if (!plan.baseline || !plan.followup) return { days: 0, totals: [] as ReturnType<typeof ingredientExposureRows>, unknownEntries: 0 };
  const first = day(plan.baseline.sampleDate) + 1, last = day(plan.followup.sampleDate) - 1;
  let unknownEntries = 0;
  for (const e of plan.entries) {
    const days = Math.max(0, Math.min(e.end ? day(e.end) : last, last) - Math.max(day(e.start), first) + 1);
    if (!days) continue;
    const taken = doseAsLabelServings(e.actual, e), frequency = amount(e.daysPerWeek);
    const noneTaken = taken === 0 || frequency === 0;
    if (!noneTaken && (taken === null || !e.product)) unknownEntries++;
    for (const i of e.product?.ingredients ?? []) {
      const identity = normalizedIngredientIdentity(i);
      if (identity.includedInParent) continue;
      const normalized = normalizedIngredientQuantity(i); const unit = normalized.unit;
      // Unknown forms and unspecified units cannot safely be merged across products.
      const key = JSON.stringify([keyText(identity.name), identity.formKey, i.category, unit, !identity.form || unit === 'other' ? e.productId : '']);
      const row = totals.get(key) ?? { name: identity.name, form: identity.form, category: i.category, unit, total: 0, products: [], unknown: false, unverified: false };
      const a = normalized.amount;
      if (!noneTaken) {
        if (taken === null || frequency === null || a === null || unit === 'other') row.unknown = true;
        else row.total += a * taken * frequency / 7 * days;
      }
      row.unverified ||= !e.product?.verified;
      if (!row.products.includes(e.product!.name)) row.products.push(e.product!.name);
      totals.set(key, row);
    }
  }
  return { days: Math.max(0, last - first + 1), totals: [...totals.values()], unknownEntries };
}
function ingredientExposureRows() { return [] as { name: string; form: string; category: string; unit: string; total: number; products: string[]; unknown: boolean; unverified: boolean }[]; }

export type PlanIngredientTotal = {
  name: string;
  category: string;
  unit: string;
  forms: string[];
  products: string[];
  prescribedTotal: number;
  actualDailyAverage: number;
  prescribedUnknown: boolean;
  actualUnknown: boolean;
  unverified: boolean;
  dailyReference: string | null;
};

/** Totals the supplement-label substances active on one regimen date.
 *  Compatible quantities are normalised before matching recorded ingredient
 *  names are combined; vitamin D mass is converted to IU and other mass to mg.
 */
export function planIngredientTotals(plan: TreatmentPlan, regimenDate: string) {
  const totals = new Map<string, PlanIngredientTotal>();
  let activeEntries = 0;
  let unknownProducts = 0;
  for (const entry of plan.entries) {
    if (!regimenDate || entry.start > regimenDate || (entry.end && entry.end < regimenDate)) continue;
    activeEntries++;
    if (!entry.product) { unknownProducts++; continue; }
    const unitsPerServing = optionalAmount(entry.unitsPerServing ?? '1');
    const prescribedDose = optionalAmount(entry.prescribed);
    const actualDose = optionalAmount(entry.actual);
    const frequency = optionalAmount(entry.daysPerWeek);
    const prescribedServings = prescribedDose === null || unitsPerServing === null || unitsPerServing <= 0 ? null : prescribedDose / unitsPerServing;
    const actualServings = actualDose === null || unitsPerServing === null || unitsPerServing <= 0 ? null : actualDose / unitsPerServing;
    const noActualIntake = actualServings === 0 || frequency === 0;
    for (const ingredient of entry.product.ingredients) {
      const identity = normalizedIngredientIdentity(ingredient);
      if (identity.includedInParent) continue;
      const normalized = normalizedIngredientQuantity(ingredient);
      const unit = normalized.unit;
      const distinctVitaminForm = ingredient.category === 'vitamin' ? identity.formKey : '';
      const key = JSON.stringify([keyText(identity.name), ingredient.category, unit, distinctVitaminForm, unit === 'other' ? entry.productId : '']);
      const row = totals.get(key) ?? {
        name: identity.name,
        category: ingredient.category,
        unit,
        forms: [],
        products: [],
        prescribedTotal: 0,
        actualDailyAverage: 0,
        prescribedUnknown: false,
        actualUnknown: false,
        unverified: false,
        dailyReference: euAdultNutrientReference(identity.name),
      };
      const convertedAmount = normalized.amount;
      if (prescribedServings === null || convertedAmount === null || unit === 'other') row.prescribedUnknown = true;
      else row.prescribedTotal += convertedAmount * prescribedServings;
      if (!noActualIntake) {
        if (actualServings === null || frequency === null || convertedAmount === null || unit === 'other') row.actualUnknown = true;
        else row.actualDailyAverage += convertedAmount * actualServings * frequency / 7;
      }
      const form = identity.form;
      if (form && !row.forms.includes(form)) row.forms.push(form);
      if (!row.products.includes(entry.product.name)) row.products.push(entry.product.name);
      row.unverified ||= !entry.product.verified;
      totals.set(key, row);
    }
  }
  const categoryOrder: Record<string, number> = { vitamin: 0, mineral: 1, lipid: 2, botanical: 3, other: 4, 'amino-acid': 5 };
  return {
    regimenDate,
    activeEntries,
    unknownProducts,
    totals: [...totals.values()].sort((a, b) => (categoryOrder[a.category] ?? 4) - (categoryOrder[b.category] ?? 4) || a.name.localeCompare(b.name) || a.forms.join(', ').localeCompare(b.forms.join(', '))),
  };
}
export function treatmentResponse(plan: TreatmentPlan) {
  const a = plan.baseline, b = plan.followup;
  if (!a || !b) return null;
  const contextIssues = historyContextIssues(a, b);
  const rows = METABOLITES.flatMap(m => {
    const left = a.measurements[m.id], right = b.measurements[m.id];
    if (!left && !right) return [];
    const av = measuredNumericValue(left), bv = measuredNumericValue(right);
    const unitsMatch = Boolean(left?.unit?.trim() && right?.unit?.trim() && keyText(left.unit) === keyText(right.unit));
    const comparable = av !== null && bv !== null && unitsMatch && !contextIssues.length;
    const before = measurementStatus(left, 'lab'), after = measurementStatus(right, 'lab');
    const rangesMatch = !!left && !!right && (left.low.trim() || left.high.trim()) && (right.low.trim() || right.high.trim()) && parseLocalizedNumber(left.low) === parseLocalizedNumber(right.low) && parseLocalizedNumber(left.high) === parseLocalizedNumber(right.high);
    const transition = !comparable ? 'not-comparable' : !rangesMatch || before === 'unscored' || after === 'unscored' ? 'range-review' : (before === 'high' || before === 'low') && after === 'normal' ? 'in-range' : before === 'normal' && (after === 'high' || after === 'low') ? 'new-outside' : (after === 'high' || after === 'low') ? 'outside' : 'in-range-both';
    return [{ id: m.id, name: m.name, left, right, before, after, delta: comparable ? bv! - av! : null, percent: comparable && av !== 0 ? (bv! - av!) / Math.abs(av!) * 100 : null, transition }];
  });
  return { quality: comparisonQuality(a, b), contextIssues, rows };
}
