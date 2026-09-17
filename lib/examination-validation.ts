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

export function examinationValidationIssues(input: unknown): string[] {
  if (!input || typeof input !== "object" || Array.isArray(input)) return ["Examination data must be an object."];
  const dataset = input as Partial<DatasetPayload>;
  const issues: string[] = [];
  for (const field of ["name", "sampleDate", "labName", "notes"] as const) {
    if (dataset[field] !== undefined && typeof dataset[field] !== "string") issues.push(`${field} must be text.`);
  }
  for (const field of ["sampleContext", "intervention", "outcomes"] as const) {
    const section = dataset[field];
    if (section === undefined) continue;
    if (!section || typeof section !== "object" || Array.isArray(section)) {
      issues.push(`${field} must be an object of text fields.`);
      continue;
    }
    for (const [key, value] of Object.entries(section)) {
      if (value !== undefined && typeof value !== "string") issues.push(`${field}.${key} must be text.`);
    }
  }
  if (issues.length) return issues;
  for (const [label, value] of [["Sample date", dataset.sampleDate], ["Intervention start date", dataset.intervention?.startDate]]) {
    if (value && !validSampleDate(value)) issues.push(`${label} must be a real calendar date entered as dd/mm/yyyy.`);
  }
  for (const key of ["energy", "sleep", "digestion", "mood", "exerciseTolerance", "pain", "weightKg", "waistCm"] as const) {
    const raw = dataset.outcomes?.[key];
    if (raw?.trim() && outcomeValue(key, raw) === null) {
      issues.push(`${key}: enter ${key === "weightKg" || key === "waistCm" ? "a positive number" : "a score from 1 to 10"}.`);
    }
  }
  const adherence = dataset.intervention?.adherence;
  if (adherence?.trim()) {
    const value = parseLocalizedNumber(adherence);
    if (value === null || value < 0 || value > 100) issues.push("Adherence must be a percentage from 0 to 100.");
  }
  const fasting = dataset.sampleContext?.fastingHours;
  if (fasting?.trim()) {
    const value = parseLocalizedNumber(fasting);
    if (value === null || value < 0) issues.push("Fasting duration must be zero or a positive number of hours.");
  }
  return issues;
}

export function outcomeResultLabel(key: keyof PatientOutcomes, raw?: string, unit = ""): string {
  if (!raw?.trim()) return "Not recorded";
  return outcomeValue(key, raw) === null ? `Invalid entry (${raw}); excluded from calculations` : `${raw}${unit}`;
}
