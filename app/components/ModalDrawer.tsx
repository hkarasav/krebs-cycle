"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { activateModal } from "../../lib/modal-lifecycle";
import { useLanguage } from "./LanguageProvider";

export default function ModalDrawer({ labelledBy, onClose, children, scrollPage = false }: {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
  scrollPage?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { language } = useLanguage();
  const [scroll, setScroll] = useState({ position: 0, maximum: 0 });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog) return activateModal(dialog);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !scrollPage) return;
    const update = () => {
      const maximum = Math.max(0, dialog.scrollHeight - dialog.clientHeight);
      const position = Math.min(maximum, Math.max(0, dialog.scrollTop));
      setScroll((previous) => previous.position === position && previous.maximum === maximum
        ? previous : { position, maximum });
    };
    const observer = new ResizeObserver(update);
    observer.observe(dialog);
    const content = dialog.querySelector('.measurement-drawer');
    if (content) observer.observe(content);
    dialog.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      dialog.removeEventListener('scroll', update);
    };
  }, [scrollPage]);

  function movePage(direction: number) {
    const dialog = dialogRef.current;
    if (dialog) dialog.scrollBy({ top: direction * dialog.clientHeight * 0.8, behavior: 'instant' });
  }

  return (
    <dialog
      ref={dialogRef}
      className={`drawer-backdrop${scrollPage ? " examination-backdrop" : ""}`}
      aria-labelledby={labelledBy}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      {children}
      {scrollPage && (
        <div className="examination-scroll-rail" data-no-translate>
          <button type="button" aria-label={language === 'el' ? 'Κύλιση προς τα πάνω' : 'Scroll examination up'}
            title={language === 'el' ? 'Κύλιση προς τα πάνω' : 'Scroll examination up'}
            disabled={scroll.position <= 0} onClick={() => movePage(-1)}>▲</button>
          <input type="range" min={0} max={Math.max(1, scroll.maximum)} step={1}
            value={scroll.position} disabled={scroll.maximum === 0}
            aria-label={language === 'el' ? 'Θέση κύλισης εξέτασης' : 'Examination scroll position'}
            aria-orientation="vertical"
            aria-valuetext={`${Math.round(scroll.maximum ? scroll.position / scroll.maximum * 100 : 0)}%`}
            title={language === 'el' ? 'Σύρετε για κύλιση της εξέτασης' : 'Drag to scroll the examination'}
            onChange={(event) => dialogRef.current?.scrollTo({ top: Number(event.target.value), behavior: 'instant' })} />
          <button type="button" aria-label={language === 'el' ? 'Κύλιση προς τα κάτω' : 'Scroll examination down'}
            title={language === 'el' ? 'Κύλιση προς τα κάτω' : 'Scroll examination down'}
            disabled={scroll.position >= scroll.maximum} onClick={() => movePage(1)}>▼</button>
        </div>
      )}
    </dialog>
  );
}
