"use client";
import Link from "next/link";
import { eur, plural } from "@/lib/format";
import { LIVE } from "@/lib/live";
import { useStore } from "@/lib/store";
import Photo from "./Photo";
export default function Dealers() {
  const { live, dealers } = useStore();
  return <div className="page"><div className="wrap"><div className="head"><div><h1>Dealeri</h1><p className="lead">Showroomuri și ateliere specializate. Insigna „Verificat” apare după controlul firmei de către un administrator.</p></div><Link className="btn" href="/vinde?tip=juridic">Vinde ca firmă</Link></div>
    {LIVE && <p className="note wait" style={{ marginBottom: 32 }}>Dealerii de mai jos sunt exemple. Paginile firmelor reale se deschid într-o etapă următoare.</p>}
    <h2 className="sr">Lista dealerilor</h2><div className="split">{dealers.map((d) => { const cars = live.filter((c) => c.sellerId === d.id), makes = [...new Set(cars.map((c) => c.make))]; return <article key={d.id} className="card"><div className="shot wide"><Photo id={d.photo} alt="" sizes="(max-width:820px) 100vw, 50vw" /></div>
      <div className="stack" style={{ gap: 10 }}><div className="row between"><h3 style={{ fontSize: "1.5rem" }}><Link href={`/dealeri/${d.id}`}>{d.name}</Link></h3><span className={`tag ${d.verified ? "ok" : "wait"}`}>{d.verified ? "Verificat" : "În verificare"}</span></div><p className="soft">{d.about}</p>
        <dl className="specs"><div><dt>Oraș</dt><dd>{d.city}</dd></div><div><dt>Activ din</dt><dd className="num">{d.since}</dd></div><div><dt>În stoc</dt><dd>{plural(cars.length, "mașină", "mașini")}</dd></div><div><dt>Prețuri de la</dt><dd className="num">{cars.length ? eur(Math.min(...cars.map((c) => c.price))) : "Fără stoc"}</dd></div></dl>{makes.length > 0 && <p className="small soft">{makes.join(", ")}</p>}</div></article>; })}</div></div>
    <section className="tint"><div className="wrap band"><h2>Cum verificăm o firmă</h2><ul className="trust"><li><h3>Datele firmei</h3><p className="soft">Denumirea și CUI-ul trebuie să corespundă unei firme active.</p></li><li><h3>Condițiile de vânzare</h3><p className="soft">Stabilim cu fiecare firmă numărul de anunțuri și costul. Fiecare contract este individual.</p></li><li><h3>Fiecare anunț</h3><p className="soft">Și mașinile dealerilor trec prin aprobare înainte să apară pe site.</p></li></ul></div></section>
    <section className="wrap band"><div className="panel wide"><div className="stack" style={{ gap: 8 }}><h2>Ai o firmă care vinde mașini?</h2><p className="soft">Creează un cont de firmă și trimite primul anunț spre aprobare.</p></div><Link className="btn" href="/vinde?tip=juridic">Vinde ca firmă</Link></div></section></div>;
}
