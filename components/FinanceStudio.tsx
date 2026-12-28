"use client";
import Link from "next/link";
import { useState } from "react";
import { eur, monthly } from "@/lib/format";
import { useStore } from "@/lib/store";
import CarCard, { carName } from "./CarCard";
import Photo from "./Photo";
import Range from "./Range";

const MONTHS = [24, 36, 48, 60, 72];
/** Pagina „Finanțare”: alegi o mașină, vezi rata peste poza ei și din ce se compune totalul. */
export default function FinanceStudio() {
  const { live } = useStore(), cars = live.filter((c) => !c.auction && c.photos[0]);
  const [id, setId] = useState("porsche-taycan-turbo"), [custom, setCustom] = useState<number | null>(null);
  const [down, setDown] = useState(25), [res, setRes] = useState(20), [months, setMonths] = useState(48), [rate, setRate] = useState(8.5);
  const car = cars.find((c) => c.id === id) ?? cars[0], price = custom ?? car?.price ?? 90000;
  const m = monthly(price, down, res, months, rate), first = price * down / 100, last = price * res / 100;
  const parts: [string, string, number][] = [["a", "Avans", first], ["b", "Mașina, în rate", price - first - last], ["c", "Dobândă", Math.max(0, m * months - (price - first - last))], ["d", "Valoare reziduală", last]];
  const total = parts.reduce((n, x) => n + x[2], 0);
  const near = cars.filter((c) => c.id !== car?.id || custom !== null).map((c) => [c, monthly(c.price, down, res, months, rate)] as const).sort((a, b) => Math.abs(a[1] - m) - Math.abs(b[1] - m)).slice(0, 3);
  return (
    <div className="wrap page">
      <div className="head"><div><h1>Cât e rata?</h1><p className="lead">Alege o mașină, apoi potrivește avansul și perioada.</p></div></div>
      <div className="studio">
        <div className="stage">
          <Photo key={car?.photos[0]} id={car?.photos[0]} alt={car ? carName(car) : ""} sizes="(max-width:1000px) 100vw, 62vw" eager />
          <div className="over-rate">
            <div><p>{custom === null && car ? carName(car) : "Preț ales de tine"}</p><p className="num">{eur(price)}</p></div>
            <div aria-live="polite"><p>Rată lunară estimată</p><p className="num amount">{eur(m)}</p></div>
          </div>
        </div>
        <div className="controls">
          <Range label="Prețul mașinii" val={eur(price)} value={price} onChange={setCustom} min={10000} max={400000} step={1000} />
          <Range label="Avans" val={`${down}% (${eur(first)})`} value={down} onChange={setDown} min={0} max={60} step={5} />
          <Range label="Valoare reziduală" val={`${res}% (${eur(last)})`} value={res} onChange={setRes} min={0} max={40} step={5} />
          <Range label="Dobândă anuală" val={`${rate.toFixed(1).replace(".", ",")}%`} value={rate} onChange={setRate} min={3} max={15} step={0.1} />
          <fieldset className="field"><legend style={{ marginBottom: 8 }}>Perioadă, în luni</legend><div className="choice even">{MONTHS.map((n) => <label key={n}><input type="radio" name="luni" checked={months === n} onChange={() => setMonths(n)} />{n}</label>)}</div></fieldset>
        </div>
      </div>
      <div className="strip" role="group" aria-label="Alege mașina">{cars.map((c) => <button key={c.id} type="button" aria-pressed={custom === null && c.id === car?.id} onClick={() => { setId(c.id); setCustom(null); }}><Photo id={c.photos[0]} alt="" sizes="180px" /><span>{carName(c)}</span><span className="soft num">{eur(c.price)}</span></button>)}</div>

      <section className="sum" aria-labelledby="total">
        <div className="head"><h2 id="total">Din ce se face totalul</h2><p className="num sumtotal">{eur(total)}</p></div>
        <div className="bar" aria-hidden="true">{parts.map(([k, , v]) => <i key={k} className={`p-${k}`} style={{ flexGrow: v / total }} />)}</div>
        <dl className="legend">{parts.map(([k, t, v]) => <div key={k}><dt><i className={`p-${k}`} aria-hidden="true" />{t}</dt><dd className="num">{eur(v)}</dd></div>)}</dl>
        <p className="soft small">Calcul orientativ cu dobânda aleasă de tine. Nu include asigurări, taxe sau comisioane și nu este o ofertă de creditare.</p>
      </section>

      <section>
        <div className="head"><h2>Mașini cu rate apropiate</h2><Link className="link" href="/masini">Toate mașinile</Link></div>
        <div className="grid">{near.map(([c, r]) => <div key={c.id} className="stack" style={{ gap: 10, alignContent: "start" }}><CarCard car={c} /><p className="tag num" style={{ justifySelf: "start" }}>{eur(r)} pe lună</p></div>)}</div>
      </section>
    </div>
  );
}
