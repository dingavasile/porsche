"use client";
import { useEffect, useState } from "react";
import { km } from "@/lib/format";
import { LIVE, type VinEvent, vinHistory } from "@/lib/live";

export const dmy = (d: string) => d.slice(0, 10).split("-").reverse().join(".");
/** Înregistrările la care rulajul scade față de cea mai mare citire dinainte. */
export function drops(list: VinEvent[]) { let top = 0; return list.filter((e) => { if (e.km == null) return false; const bad = e.km < top; top = Math.max(top, e.km); return bad; }); }
export function EventList({ list, onDelete }: { list: VinEvent[]; onDelete?: (e: VinEvent) => void }) {
  const bad = drops(list);
  return <div className="stack">{bad.length > 0 && <p className="note bad"><strong>Rulajul scade între înregistrări.</strong> Cere explicații și documente înainte să plătești.</p>}
    <ul className="proof">{list.map((e, i) => <li key={e.id ?? `a${i}`}><div><strong>{e.kind === "Anunț" ? "Anunț pe site" : e.kind}</strong><p className="soft">{e.kind === "Anunț" ? "Rulaj declarat de vânzător" : `Sursa: ${e.source}`}{e.note && `. ${e.note}`}</p>{onDelete && e.id && <button type="button" className="link small" style={{ padding: 0 }} onClick={() => onDelete(e)}>Șterge înregistrarea</button>}</div><div className="num" style={{ textAlign: "right" }}><strong>{e.km == null ? "Fără rulaj" : km(e.km)}</strong><p className={bad.includes(e) ? "err" : "soft"}>{bad.includes(e) ? `${dmy(e.at)}, mai mic` : dmy(e.at)}</p></div></li>)}</ul></div>;
}
export default function VinHistory({ vin }: { vin: string }) {
  const [list, setList] = useState<VinEvent[] | null>(null), [fail, setFail] = useState(false);
  useEffect(() => { let on = true; setList(null); setFail(false); if (LIVE) void vinHistory(vin).then((x) => { if (on) { if (x) setList(x); else setFail(true); } }); return () => { on = false; }; }, [vin]);
  if (!LIVE) return <p className="soft">Registrul este activ doar pe site-ul cu conturi reale.</p>;
  if (fail) return <p className="err" role="alert">Registrul nu a putut fi citit. Încearcă din nou.</p>;
  if (!list) return <p role="status">Se caută în registru.</p>;
  return list.length ? <EventList list={list} /> : <p className="soft">Nu avem nicio înregistrare pentru această serie. Asta nu înseamnă că mașina nu are istoric.</p>;
}
