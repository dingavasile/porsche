"use client";
import Link from "next/link";
import { useState } from "react";
import { cleanVin, validVin, vinMake } from "@/lib/format";
import { useStore } from "@/lib/store";
import { carName } from "./CarCard";
export default function VinCheck() {
  const { live } = useStore(); const [v, setV] = useState(""), [vin, setVin] = useState(""), [err, setErr] = useState("");
  const car = live.find((c) => c.vin === vin);
  return <div className="wrap page"><div className="head"><div><h1>Verificare VIN</h1><p className="lead">Seria are 17 caractere. O găsești în talon, la rubrica E, sau la baza parbrizului.</p></div></div>
    <form className="stack narrow" noValidate onSubmit={(e) => { e.preventDefault(); const x = cleanVin(v); if (!validVin(x)) { setVin(""); return setErr(`Seria trebuie să aibă 17 litere și cifre, fără I, O sau Q. Ai introdus ${x.length}.`); } setErr(""); setVin(x); }}>
      <label className="field">Serie VIN<input value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" spellCheck={false} aria-invalid={!!err} aria-describedby="vin-e" style={{ textTransform: "uppercase", fontSize: "1.2rem", minHeight: 60 }} /><span id="vin-e" className={err ? "err" : "hint"} role={err ? "alert" : undefined}>{err || "Pentru test: WP0ZZZ99ZPS000101"}</span></label>
      <div><button className="btn">Verifică seria</button></div>
    </form>
    {vin && <section className="stack narrow" style={{ marginTop: 48 }} aria-live="polite"><h2>{vin}</h2>
      <dl className="specs"><div><dt>Format</dt><dd>Corect</dd></div><div><dt>Producător</dt><dd>{vinMake(vin) ?? "Necunoscut în lista noastră"}</dd></div><div><dt>Anunț pe site</dt><dd>{car ? <Link className="link" href={`/masini/${car.id}`}>{carName(car)}</Link> : "Niciunul"}</dd></div></dl>
      <p className="note wait">Istoricul de daune, furt și kilometri cere un furnizor extern, care nu este conectat încă. Acum verificăm doar formatul și producătorul.</p></section>}</div>;
}
