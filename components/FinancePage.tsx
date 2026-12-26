"use client";
import Link from "next/link";
import { useState } from "react";
import { eur, monthly } from "@/lib/format";
import { useStore } from "@/lib/store";
import CarCard from "./CarCard";
import Faq from "./Faq";
import { Range } from "./Finance";

const TERMS = [24, 36, 48, 60, 72];
export default function FinancePage() {
  const { live } = useStore();
  const [p, setP] = useState(90000), [down, setDown] = useState(25), [res, setRes] = useState(20), [months, setMonths] = useState(48), [rate, setRate] = useState(8.5);
  const at = (n: number) => { const m = monthly(p, down, res, n, rate); return { m, total: p * (down + res) / 100 + m * n }; };
  const now = at(months), cost = now.total - p, a = p * down / 100, r = p * res / 100, paid = p - a - r;
  const near = live.filter((c) => !c.auction && c.price <= p).sort((x, y) => y.price - x.price).slice(0, 4);
  return <div className="page">
    <div className="wrap"><div className="head"><div><h1>Calculator de rate</h1><p className="lead">Schimbă suma, avansul și perioada. Rata, dobânda totală și comparația se refac pe loc.</p></div></div>
      <div className="fin"><div className="stack" style={{ gap: 26 }}>
        <Range label="Prețul mașinii" val={eur(p)} v={p} f={setP} min={10000} max={400000} step={1000} /><Range label="Avans" val={`${down}% (${eur(a)})`} v={down} f={setDown} min={0} max={60} step={5} /><Range label="Valoare reziduală" val={`${res}% (${eur(r)})`} v={res} f={setRes} min={0} max={40} step={5} /><Range label="Perioadă" val={`${months} de luni`} v={months} f={setMonths} min={24} max={72} step={12} /><Range label="Dobândă anuală" val={`${rate.toFixed(1).replace(".", ",")}%`} v={rate} f={setRate} min={3} max={15} step={0.1} /></div>
        <div className="result"><div aria-live="polite"><p className="soft">Rată lunară estimată</p><p className="sum num">{eur(now.m)}</p></div>
          <div className="bar" role="img" aria-label={`Din total: avans ${eur(a)}, rate fără dobândă ${eur(paid)}, valoare reziduală ${eur(r)}, dobândă ${eur(cost)}`}>{[[a, "a"], [paid, "b"], [r, "c"], [cost, "d"]].map(([n, k]) => <i key={k} className={String(k)} style={{ flexGrow: Math.max(0, Number(n)) }} />)}</div>
          <dl className="legend num">{[["a", "Avans", a], ["b", "Rate, fără dobândă", paid], ["c", "Valoare reziduală", r], ["d", "Dobândă totală", cost]].map(([k, t, n]) => <div key={t}><dt><i className={String(k)} />{t}</dt><dd>{eur(Number(n))}</dd></div>)}<div className="tot"><dt>Total plătit</dt><dd>{eur(now.total)}</dd></div></dl></div></div></div>
    <section className="wrap band"><div className="head"><div><h2>Compară perioadele</h2><p className="lead">O perioadă mai lungă scade rata, dar crește dobânda plătită în total.</p></div></div>
      <div className="tablewrap" tabIndex={0} role="region" aria-label="Comparație pe perioade"><table className="num"><thead><tr><th>Perioadă</th><th>Rată lunară</th><th>Dobândă totală</th><th>Total plătit</th><th><span className="sr">Alege</span></th></tr></thead><tbody>{TERMS.map((n) => { const x = at(n); return <tr key={n} className={n === months ? "sel" : ""}><td>{n} de luni</td><td><strong>{eur(x.m)}</strong></td><td>{eur(x.total - p)}</td><td>{eur(x.total)}</td><td style={{ textAlign: "right" }}>{n === months ? "Aleasă" : <button className="link" aria-label={`Alege ${n} de luni`} onClick={() => setMonths(n)}>Alege</button>}</td></tr>; })}</tbody></table></div></section>
    {near.length > 0 && <section className="wrap band"><div className="head"><h2>Mașini până în {eur(p)}</h2><Link className="link" href="/masini?sort=scump">Vezi toate mașinile</Link></div><div className="grid">{near.map((c) => <CarCard key={c.id} car={c} />)}</div></section>}
    <section className="tint"><div className="wrap band"><h2>Ce înseamnă termenii</h2><ul className="trust four"><li><h3>Avans</h3><p className="soft">Suma plătită la început. Cu cât e mai mare, cu atât finanțezi și plătești dobândă pentru mai puțin.</p></li><li><h3>Valoare reziduală</h3><p className="soft">Partea rămasă pentru finalul contractului de leasing. O achiți ca să păstrezi mașina.</p></li><li><h3>DAE</h3><p className="soft">Costul anual total, cu dobândă și comisioane. Compară ofertele după DAE, nu doar după dobândă.</p></li><li><h3>Cheltuieli separate</h3><p className="soft">CASCO, RCA, înmatriculare și comisioane. Adaugă-le în buget, pentru că nu intră în calculul de aici.</p></li></ul></div></section>
    <Faq items={[["Este o ofertă de credit?", "Nu. Este un calcul orientativ, cu dobânda aleasă de tine. Oferta reală vine de la bancă sau de la firma de leasing, după analiza dosarului."], ["Site-ul acordă finanțare?", "Nu. Cumpărătorul alege finanțatorul și semnează direct cu el, iar vânzătorul primește banii conform contractului dintre ei."], ["Pot finanța o mașină de la o persoană fizică?", "Unele bănci și firme de leasing acceptă, cu evaluarea mașinii și condiții de vechime. Întreabă finanțatorul înainte să dai un avans."], ["Ce aleg, leasing sau credit?", "La leasing, mașina rămâne a finanțatorului până la final. La creditul de consum, devine a ta de la cumpărare. Compară DAE și costul asigurărilor cerute."]]} />
  </div>;
}
