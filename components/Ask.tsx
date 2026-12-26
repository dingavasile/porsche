"use client";
import { useEffect, useRef } from "react";
/** Dialog de confirmare. Elementul nativ <dialog> ține focusul înăuntru și se închide cu Escape. */
export default function Ask({ open, title, text, yes, onYes, onClose }: { open: boolean; title: string; text: string; yes: string; onYes: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className="ask" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="stack"><h2>{title}</h2><p className="soft">{text}</p><div className="row"><button type="button" className="btn" onClick={() => { onYes(); onClose(); }}>{yes}</button><button type="button" className="btn line" onClick={onClose}>Renunță</button></div></div>
    </dialog>
  );
}
