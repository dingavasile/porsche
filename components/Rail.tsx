"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Chevron } from "./Icons";
/** Șir orizontal cu săgeți, pentru cine nu poate glisa cu degetul. Săgețile dispar dacă încape tot. */
export default function Rail({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState({ start: true, end: true });
  const read = useCallback(() => {
    const b = box.current; if (!b) return;
    const start = b.scrollLeft < 8, end = b.scrollLeft + b.clientWidth > b.scrollWidth - 8;
    setAt((p) => (p.start === start && p.end === end ? p : { start, end }));
  }, []);
  useEffect(() => { const o = new ResizeObserver(read); o.observe(box.current!); read(); return () => o.disconnect(); }, [read, children]);
  const go = (d: 1 | -1) => box.current?.scrollBy({ left: d * Math.max(180, box.current.clientWidth * 0.8), behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" });
  const arrow = (d: 1 | -1, off: boolean, name: string) => <button type="button" className={`arrow ${d < 0 ? "prev" : "next"}`} aria-label={name} aria-disabled={off} onClick={() => !off && go(d)}><Chevron /></button>;
  return <>
    <div className="railhead"><p>{title}</p>{!(at.start && at.end) && <div>{arrow(-1, at.start, "Înapoi")}{arrow(1, at.end, "Înainte")}</div>}</div>
    <div className="strip" role="group" aria-label={label} ref={box} onScroll={read}>{children}</div>
  </>;
}
