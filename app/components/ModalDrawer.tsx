"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { activateModal } from "../../lib/modal-lifecycle";

export default function ModalDrawer({ labelledBy, onClose, children }: {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog) return activateModal(dialog);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="drawer-backdrop"
      aria-labelledby={labelledBy}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      {children}
    </dialog>
  );
}
