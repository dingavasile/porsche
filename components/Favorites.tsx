"use client";
import Link from "next/link";
import { eur, km } from "@/lib/format";
import { topBid, useStore } from "@/lib/store";
import type { Car } from "@/lib/data";
import CarCard, { carName } from "./CarCard";
export default function Favorites() {
  const { live, favs, bids } = useStore(), ideas = live.filter((c) => !favs.includes(c.id)).slice(0, 4); const cars = favs.map((f) => live.find((c) => c.id === f)).filter((c): c is Car => !!c);
  const rows: [string, (c: Car) => string][] = [["Preț", (c) => eur(c.auction ? topBid(c, bids) : c.price)], ["An", (c) => String(c.year)], ["Rulaj", (c) => km(c.km)], ["Putere", (c) => `${c.hp} CP`], ["0-100 km/h", (c) => (c.accel ? `${c.accel.toFixed(1).replace(".", ",")} s` : "Nespecificat")], ["Combustibil", (c) => c.fuel], ["Cutie", (c) => c.gearbox], ["Proprietari", (c) => (c.owners ? String(c.owners) : "Nespecificat")], ["Oraș", (c) => c.city]];
  return <div className="wrap page"><div className="head"><div><h1>Favorite</h1><p className="lead">Mașinile salvate în acest browser. De la două în sus, le compari punct cu punct.</p></div>{cars.length > 0 && <Link className="btn line" href="/masini">Caută mai multe</Link>}</div>
    {!cars.length ? <div className="empty"><h2>Nu ai salvat nicio mașină</h2><p className="soft">Apasă inima de pe un anunț. De la două mașini în sus, le poți compara aici.</p><Link className="btn" href="/masini">Caută mașini</Link></div> : <><h2 className="sr">Mașini salvate</h2>
      <div className="grid">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div>
      {cars.length > 1 && <section style={{ paddingTop: 72 }}><h2 style={{ marginBottom: 20 }}>Comparație</h2><div className="tablewrap" tabIndex={0} role="region" aria-label="Tabel de comparație"><table className="num" style={{ minWidth: 180 * (cars.length + 1) }}><thead><tr><th scope="col">Criteriu</th>{cars.map((c) => <th key={c.id} scope="col" style={{ color: "var(--ink)", fontWeight: 560, whiteSpace: "normal" }}>{carName(c)}</th>)}</tr></thead><tbody>{rows.map(([t, f]) => <tr key={t}><th scope="row">{t}</th>{cars.map((c) => <td key={c.id}>{f(c)}</td>)}</tr>)}</tbody></table></div></section>}</>}
    {ideas.length > 0 && <section style={{ paddingTop: 72 }}><h2 style={{ marginBottom: 28 }}>{cars.length ? "Poate te interesează și" : "De unde poți începe"}</h2><div className="grid">{ideas.map((c) => <CarCard key={c.id} car={c} />)}</div></section>}</div>;
}
