"use client";

import { useEffect, useState, type FocusEvent, type InputHTMLAttributes } from "react";
import { displayDate, parseDisplayDate } from "../../lib/date-format";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> & {
  value: string;
  onValueChange: (isoDate: string) => void;
  onDateBlur?: (event: FocusEvent<HTMLInputElement>) => void;
};

export default function LocalDateInput({ value, onValueChange, onDateBlur, ...props }: Props) {
  const [draft, setDraft] = useState(() => displayDate(value));
  useEffect(() => setDraft(displayDate(value)), [value]);

  return <input
    {...props}
    type="text"
    inputMode="numeric"
    autoComplete="off"
    placeholder="dd/mm/yyyy"
    pattern="(?:0?[1-9]|[12][0-9]|3[01])/(?:0?[1-9]|1[0-2])/\d{4}"
    value={draft}
    onChange={(event) => {
      const next = event.target.value;
      setDraft(next);
      const parsed = parseDisplayDate(next);
      if (parsed !== null) onValueChange(parsed);
    }}
    onBlur={(event) => {
      const parsed = parseDisplayDate(draft);
      if (parsed !== null) {
        onValueChange(parsed);
        setDraft(displayDate(parsed));
      }
      onDateBlur?.(event);
    }}
  />;
}
