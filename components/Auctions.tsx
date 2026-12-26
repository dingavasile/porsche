"use client";
import Link from "next/link";
import { eur, plural } from "@/lib/format";
import { LIVE } from "@/lib/live";
import { BID_STEP, endsAt, topBid, useStore } from "@/lib/store";
import CarCard from "./CarCard";
import Faq from "./Faq";
export default function Auctions() {
  const { live, bids, ready, startedAt } = useStore(), all = live.filter((c) => c.auction).sort((a, b) => endsAt(a, startedAt) - endsAt(b, startedAt));
  const over = (c: (typeof all)[number]) => ready && startedAt > 0 && endsAt(c, startedAt) <= Date.now(), cars = all.filter((c) => !over(c)), done = all.filter(over);
  const starts = cars.map((c) => topBid(c, bids));
  return <div className="page"><div className="wrap"><div className="head"><div><h1>Licitații</h1><p className="lead">Vezi oferta curentă și timpul rămas. Cine câștigă stabilește vizionarea și plata direct cu vânzătorul.</p></div><Link className="btn" href="/vinde">Vinde o mașină</Link></div>
    {LIVE && <p className="note wait" style={{ marginBottom: 32 }}>Licitațiile de mai jos sunt exemple. Ofertele reale se deschid într-o etapă următoare.</p>}
    {cars.length > 0 && <dl className="stats num"><div><dt>Licitații active</dt><dd>{cars.length}</dd></div><div><dt>Cea mai mică ofertă</dt><dd>{eur(Math.min(...starts))}</dd></div><div><dt>Cea mai mare ofertă</dt><dd>{eur(Math.max(...starts))}</dd></div><div><dt>Pas minim</dt><dd>{eur(BID_STEP)}</dd></div></dl>}
    {cars.length ? <><h2 className="sr">Licitații active</h2><div className="grid">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div></> : <div className="empty"><h2>Nicio licitație activă</h2><p className="soft">Între timp, vezi mașinile la preț fix.</p><Link className="btn" href="/masini?tip=fix">Mașini la preț fix</Link></div>}</div>
    {done.length > 0 && <section className="wrap band"><h2>Încheiate recent</h2><p className="soft" style={{ margin: "8px 0 28px" }}>{plural(done.length, "licitație", "licitații")}</p><div className="grid">{done.map((c) => <CarCard key={c.id} car={c} />)}</div></section>}
    <section className="tint"><div className="wrap band"><h2>Cum decurge o licitație</h2><ol className="checks"><li><h3>Studiezi mașina</h3><p className="soft">Citești descrierea, istoricul și seria VIN, apoi ceri o vizionare înainte să oferi.</p></li><li><h3>Trimiți oferta</h3><p className="soft">Fiecare ofertă depășește suma curentă cu cel puțin {eur(BID_STEP)}. O confirmi înainte să plece.</p></li><li><h3>Urmărești timpul</h3><p className="soft">Cronometrul din anunț arată cât mai rămâne până la închidere.</p></li><li><h3>Stabilești predarea</h3><p className="soft">Câștigătorul ia legătura cu vânzătorul pentru inspecție, contract și plată.</p></li></ol></div></section>
    <Faq items={[["Plătesc prin site?", "Nu. Site-ul face legătura între cumpărător și vânzător. Contractul și plata se fac direct între voi."], ["Pot vedea mașina înainte?", "Da, și îți recomandăm să o faci. Cere o vizionare din pagina anunțului și mergi cu un specialist."], ["Ce verific înainte să ofer?", "Seria, istoricul de kilometri, actele și starea tehnică. Stabilește-ți suma maximă înainte și adaugă taxele de înmatriculare."]]} />
  </div>;
}
