"use client";
import { useEffect, useId, useRef, useState } from "react";
import { plain } from "@/lib/format";
import { Check, Chevron } from "./Icons";

export type Option = string | [value: string, label: string];
type Props = { label: string; options: readonly Option[]; value?: string; defaultValue?: string; name?: string; onChange?: (v: string) => void; className?: string };

/** Listă derulantă proprie, după modelul ARIA „select-only combobox”. */
export default function Select({ label, options, value, defaultValue = "", name, onChange, className = "field" }: Props) {
  const id = useId(), box = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null), typed = useRef({ text: "", at: 0 });
  const [own, setOwn] = useState(defaultValue), [open, setOpen] = useState(false), [up, setUp] = useState(false), [at, setAt] = useState(0);
  const opts = options.map((o) => (typeof o === "string" ? ([o, o] as const) : o));
  const now = value ?? own, picked = Math.max(0, opts.findIndex(([v]) => v === now));

  const show = () => {
    const r = box.current!.getBoundingClientRect(), need = Math.min(340, opts.length * 44 + 16);
    setUp(window.innerHeight - r.bottom < need && r.top > window.innerHeight - r.bottom);
    setAt(picked); setOpen(true);
  };
  const pick = (i: number) => { setOwn(opts[i][0]); if (opts[i][0] !== now) onChange?.(opts[i][0]); setOpen(false); };
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [open]);
  useEffect(() => {
    const ul = list.current, li = ul?.children[at] as HTMLElement | undefined;
    if (!open || !ul || !li) return;
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop - 6;
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight + 6;
  }, [at, open]);

  const key = (e: React.KeyboardEvent) => {
    const k = e.key, last = opts.length - 1;
    if (k === "Tab") { if (open) pick(at); return; }
    if (k === "Escape") { if (open) { e.stopPropagation(); setOpen(false); } return; }
    if (k === "Enter" || (k === " " && Date.now() - typed.current.at > 600)) { e.preventDefault(); if (open) pick(at); else show(); return; }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(k)) {
      e.preventDefault(); if (!open) return show();
      setAt(k === "Home" ? 0 : k === "End" ? last : Math.min(last, Math.max(0, at + (k === "ArrowDown" ? 1 : -1)))); return;
    }
    if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault(); const t = typed.current; t.text = Date.now() - t.at > 600 ? k : t.text + k; t.at = Date.now();
      const i = opts.findIndex(([, l]) => plain(l).startsWith(plain(t.text)));
      if (!open) show(); if (i >= 0) setAt(i);
    }
  };
  return (
    <div className={`select ${className}`} ref={box}>
      <span id={`${id}l`}>{label}</span>
      <button type="button" className="trigger" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}b`} aria-labelledby={`${id}l ${id}v`}
        aria-activedescendant={open ? `${id}o${at}` : undefined} onClick={() => (open ? setOpen(false) : show())} onKeyDown={key}><span id={`${id}v`}>{opts[picked]?.[1]}</span><Chevron /></button>
      {name && <input type="hidden" name={name} value={now} />}
      <ul ref={list} id={`${id}b`} role="listbox" aria-labelledby={`${id}l`} hidden={!open} className={`menu ${up ? "up" : ""} ${opts.length > 7 ? "long" : ""}`}>
        {opts.map(([v, l], i) => <li key={v} id={`${id}o${i}`} role="option" aria-selected={i === picked} data-at={i === at || undefined} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(i)}><span>{l}</span>{i === picked && <Check />}</li>)}
      </ul>
    </div>
  );
}
