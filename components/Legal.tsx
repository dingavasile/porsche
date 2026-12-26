import type { ReactNode } from "react";
import { LEGAL_DATE, LEGAL_READY } from "@/lib/site";

export type Section = [id: string, title: string, body: ReactNode];
/** Pagină legală: cuprins fix în stânga, text în dreapta. */
export default function Legal({ title, lead, sections }: { title: string; lead: string; sections: Section[] }) {
  return <div className="wrap page">
    <h1>{title}</h1><p className="lead" style={{ margin: "16px 0 8px" }}>{lead}</p>
    <p className="soft small">Versiunea din {new Date(LEGAL_DATE).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" })}</p>
    {!LEGAL_READY && <p className="note wait" style={{ marginTop: 20 }}><strong>Ciornă.</strong> Datele administratorului lipsesc, iar textul nu a fost încă verificat de un jurist.</p>}
    <div className="acct" style={{ marginTop: 40 }}>
      <nav className="side" aria-label="Cuprins">{sections.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
      <div className="legal">{sections.map(([id, t, body]) => <section key={id} id={id}><h2>{t}</h2>{body}</section>)}</div>
    </div>
  </div>;
}
