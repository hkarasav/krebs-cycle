import { type DatasetPayload } from './metabolism';
import { type TreatmentPlan, type TreatmentRecord } from './treatment';
import { validSampleDate } from './examination-validation';

export function examinationPlans(records: TreatmentRecord<TreatmentPlan>[], datasets: DatasetPayload[], id: string) {
  const current = datasets.find(d => d.id === id);
  const priorDate = current && validSampleDate(current.sampleDate)
    ? datasets.filter(d => validSampleDate(d.sampleDate) && d.sampleDate < current.sampleDate).map(d => d.sampleDate).sort().at(-1) : undefined;
  const priorIds = new Set(datasets.filter(d => d.sampleDate === priorDate).map(d => d.id));
  return {
    prescribed: records.filter(r => r.data.baselineId === id),
    incoming: records.filter(r => r.data.baselineId !== id && (r.data.followupId === id || (!r.data.followupId && priorIds.has(r.data.baselineId)))),
  };
}
