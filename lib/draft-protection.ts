export function canReplaceDraft(saved: string | null, next: unknown, confirm: () => boolean) {
  if (!saved || saved === JSON.stringify(next)) return true;
  return confirm();
}

export function persistExaminationDraft(storage: () => Pick<Storage, "setItem">, dataset: unknown) {
  try {
    storage().setItem("mitotrace-examination-draft", JSON.stringify(dataset));
    return true;
  } catch { return false; }
}
