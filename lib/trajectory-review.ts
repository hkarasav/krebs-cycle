import { measuredNumericValue, type DatasetPayload } from './metabolism';

export function trajectoryReview(datasets: DatasetPayload[], metaboliteId: string) {
  const visits = datasets.filter(d => measuredNumericValue(d.measurements[metaboliteId]) !== null);
  const urine = visits.some(d => d.sampleContext?.specimenType?.toLowerCase().includes('urine') || d.sampleContext?.urineNormalization);
  const fields = [
    { label: 'Specimen type', value: (d: DatasetPayload) => d.sampleContext?.specimenType },
    { label: 'Laboratory method', value: (d: DatasetPayload) => d.sampleContext?.laboratoryMethod },
    ...(urine ? [{ label: 'Urine normalisation', value: (d: DatasetPayload) => d.sampleContext?.urineNormalization }] : []),
    { label: 'Unit', value: (d: DatasetPayload) => d.measurements[metaboliteId]?.unit },
  ];
  return visits.map(dataset => ({ dataset, issues: fields.flatMap(field => {
    const value = field.value(dataset)?.trim() || '';
    const distinct = new Set(visits.map(d => field.value(d)?.trim().toLowerCase()).filter(Boolean));
    return !value ? [{ field: field.label, value, reason: 'Not recorded' }] : distinct.size > 1 ? [{ field: field.label, value, reason: 'Differs between examinations' }] : [];
  }) })).filter(row => row.issues.length);
}
