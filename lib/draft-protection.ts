export function canReplaceDraft(saved: string | null, next: unknown, confirm: () => boolean) {
  if (!saved || saved === JSON.stringify(next)) return true;
  return confirm();
}
