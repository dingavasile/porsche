"use client";
import Link from "next/link";
import { plural } from "@/lib/format";
import { useStore } from "@/lib/store";
import Photo from "./Photo";
export default function Dealers() {
  const { live, dealers } = useStore();
  return <div className="wrap page"><div className="head"><div><h1>Dealeri</h1><p className="lead">Insigna „Verificat” apare după controlul firmei de către un administrator.</p></div><Link className="btn" href="/vinde?tip=juridic">Vinde ca firmă</Link></div>
    <h2 className="sr">Lista dealerilor</h2><div className="split">{dealers.map((d) => <article key={d.id} className="card"><div className="shot"><Photo id={d.photo} alt="" sizes="(max-width:820px) 100vw, 50vw" /></div>
      <div className="stack" style={{ gap: 8 }}><div className="row between"><h3><Link href={`/dealeri/${d.id}`}>{d.name}</Link></h3><span className={`tag ${d.verified ? "ok" : "wait"}`}>{d.verified ? "Verificat" : "În verificare"}</span></div><p className="soft">{d.about}</p><p>{d.city}, {plural(live.filter((c) => c.sellerId === d.id).length, "mașină", "mașini")}</p></div></article>)}</div></div>;
}
