import { parseLocalizedNumber, type DatasetPayload, type PatientOutcomes } from "./metabolism";

export function validSampleDate(value?: string): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function outcomeValue(key: keyof PatientOutcomes, raw?: string): number | null {
  const value = parseLocalizedNumber(raw);
  if (value === null) return null;
  if (key === "weightKg" || key === "waistCm") return value > 0 ? value : null;
  if (key === "primaryGoals") return null;
  return value >= 1 && value <= 10 ? value : null;
}

export function examinationValidationIssues(dataset: Partial<DatasetPayload>): string[] {
  const issues: string[] = [];
  for (const [label, value] of [["Sample date", dataset.sampleDate], ["Intervention start date", dataset.intervention?.startDate]]) {
    if (value && !validSampleDate(value)) issues.push(`${label} must be a real calendar date in YYYY-MM-DD format.`);
  }
  for (const key of ["energy", "sleep", "digestion", "mood", "exerciseTolerance", "pain", "weightKg", "waistCm"] as const) {
    const raw = dataset.outcomes?.[key];
    if (raw?.trim() && outcomeValue(key, raw) === null) {
      issues.push(`${key}: enter ${key === "weightKg" || key === "waistCm" ? "a positive number" : "a score from 1 to 10"}.`);
    }
  }
  return issues;
}

export function outcomeResultLabel(key: keyof PatientOutcomes, raw?: string, unit = ""): string {
  if (!raw?.trim()) return "Not recorded";
  return outcomeValue(key, raw) === null ? `Invalid entry (${raw}); excluded from calculations` : `${raw}${unit}`;
}
