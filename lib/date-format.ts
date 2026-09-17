import { validSampleDate } from "./examination-validation";

/** Dates remain ISO internally so sorting and interval calculations stay reliable. */
export function displayDate(value?: string, fallback = ""): string {
  if (!value) return fallback;
  const dateOnly = value.slice(0, 10);
  if (!validSampleDate(dateOnly)) return value;
  const [year, month, day] = dateOnly.split("-");
  return `${day}/${month}/${year}`;
}

export function parseDisplayDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
  if (!match) return null;
  const iso = `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  return validSampleDate(iso) ? iso : null;
}

