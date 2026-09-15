import { METABOLITES, type DatasetPayload } from './metabolism';

// Exact aliases only: this is spelling normalization, not unit conversion.
export function creatinineRatioUnit(unit?: string) {
  return /^mmol\s*\/\s*mol\s*(?:crea|cr|creatinine)\.?$/i.test(unit?.trim() ?? '');
}

export function trajectoryUnitKey(unit?: string) {
  return creatinineRatioUnit(unit) ? 'mmol/mol creatinine' : unit?.trim().toLowerCase() || '';
}

// Derive per result, never relabel an entire mixed blood/urine examination.
// Explicit sample context takes precedence; inferred fields are not persisted.
export function measurementContext(dataset: DatasetPayload, id: string) {
  const context = { ...dataset.sampleContext };
  const category = METABOLITES.find(m => m.id === id)?.category;
  const eligible = ['Krebs cycle', 'Organic acids', 'Carbohydrate & ketones'].includes(category ?? '');
  const supported = eligible && creatinineRatioUnit(dataset.measurements[id]?.unit);
  const specimen = context.specimenType?.trim().toLowerCase();
  const normalization = context.urineNormalization?.trim().toLowerCase();
  const inferred: string[] = [];
  if (supported && (!specimen || specimen === 'urine') && (!normalization || normalization === 'creatinine corrected')) {
    if (!specimen) { context.specimenType = 'Urine'; inferred.push('Specimen type'); }
    if (!normalization) { context.urineNormalization = 'Creatinine corrected'; inferred.push('Urine normalisation'); }
  }
  return { context, inferred };
}
