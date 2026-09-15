import { measuredNumericValue, type DatasetPayload } from './metabolism';
import { measurementContext, trajectoryUnitKey } from './measurement-context';

export function trajectoryReview(datasets: DatasetPayload[], metaboliteId: string) {
  const visits = datasets.filter(d => measuredNumericValue(d.measurements[metaboliteId]) !== null);
  const context = (d: DatasetPayload) => measurementContext(d, metaboliteId).context;
  const urine = visits.some(d => context(d).specimenType?.toLowerCase().includes('urine') || context(d).urineNormalization);
  const fields = [
    { label: 'Specimen type', value: (d: DatasetPayload) => context(d).specimenType },
    { label: 'Laboratory method', value: (d: DatasetPayload) => context(d).laboratoryMethod },
    ...(urine ? [{ label: 'Urine normalisation', value: (d: DatasetPayload) => context(d).urineNormalization }] : []),
    { label: 'Unit', value: (d: DatasetPayload) => d.measurements[metaboliteId]?.unit },
  ];
  return visits.map(dataset => ({ dataset, issues: fields.flatMap(field => {
    const value = field.value(dataset)?.trim() || '';
    const distinct = new Set(visits.map(d => field.label === 'Unit' ? trajectoryUnitKey(field.value(d)) : field.value(d)?.trim().toLowerCase()).filter(Boolean));
    return !value ? [{ field: field.label, value, reason: 'Not recorded' }] : distinct.size > 1 ? [{ field: field.label, value, reason: 'Differs between examinations' }] : [];
  }) })).filter(row => row.issues.length);
}
