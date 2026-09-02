const scrollLocks = new WeakMap<Document, { count: number; overflow: string }>();

/** Native modality supplies focus containment and makes the background inert. */
export function activateModal(dialog: HTMLDialogElement) {
  const page = dialog.ownerDocument;
  const opener = page.activeElement as HTMLElement | null;
  dialog.showModal();
  const lock = scrollLocks.get(page) ?? { count: 0, overflow: page.body.style.overflow };
  lock.count += 1;
  scrollLocks.set(page, lock);
  page.body.style.overflow = "hidden";
  dialog.querySelector<HTMLElement>(".drawer-header .icon-button")?.focus({ preventScroll: true });

  let released = false;
  return () => {
    if (released) return;
    released = true;
    dialog.close();
    lock.count -= 1;
    if (lock.count === 0) {
      page.body.style.overflow = lock.overflow;
      scrollLocks.delete(page);
    }
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };
}
