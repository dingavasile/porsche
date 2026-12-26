"use client";
import Link from "next/link";
import { eur, num, plural } from "@/lib/format";
import { useStore } from "@/lib/store";
import CarCard from "./CarCard";
import Photo from "./Photo";
export default function DealerPage({ id }: { id: string }) {
  const { live, dealers } = useStore(); const d = dealers.find((x) => x.id === id)!; const cars = live.filter((c) => c.sellerId === id), others = dealers.filter((x) => x.id !== id);
  const avg = (f: (c: (typeof cars)[number]) => number) => cars.reduce((a, c) => a + f(c), 0) / (cars.length || 1);
  return <div className="page" style={{ paddingTop: 0 }}><div className="cover"><Photo id={d.photo} alt="" eager /></div>
    <div className="wrap" style={{ paddingTop: 44 }}><div className="head"><div><h1>{d.name}</h1><p className="lead">{d.about}</p><p className="row"><span className={`tag ${d.verified ? "ok" : "wait"}`}>{d.verified ? "Verificat" : "În verificare"}</span>{d.city}, din {d.since}</p></div></div>
      {cars.length > 0 && <dl className="stats num"><div><dt>În stoc</dt><dd>{cars.length}</dd></div><div><dt>Preț mediu</dt><dd>{eur(avg((c) => c.price))}</dd></div><div><dt>Rulaj mediu</dt><dd>{num(avg((c) => c.km))} km</dd></div><div><dt>Putere medie</dt><dd>{num(avg((c) => c.hp))} CP</dd></div></dl>}
      <h2 style={{ marginBottom: 28 }}>{plural(cars.length, "mașină", "mașini")} în stoc</h2><div className="grid">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div></div>
    <section className="wrap band"><h2 style={{ marginBottom: 20 }}>Alți dealeri</h2><div className="makes">{others.map((o) => <Link key={o.id} href={`/dealeri/${o.id}`}>{o.name}<span>{o.city}</span></Link>)}</div></section></div>;
}
