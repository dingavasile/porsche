"use client";
import Link from "next/link";
import { useState } from "react";
import { cleanVin, validVin, vinDetails } from "@/lib/format";
import { useStore } from "@/lib/store";
import CarCard, { carName } from "./CarCard";
import Faq from "./Faq";

const PARTS: [string, string, string, number, number][] = [
  ["a", "Producătorul", "Primele trei caractere arată cine a construit mașina și în ce regiune este înregistrat.", 0, 3],
  ["b", "Modelul", "Următoarele șase descriu caroseria, motorul și echiparea. Mărcile europene completează des cu litera Z.", 3, 9],
  ["c", "Exemplarul", "Ultimele opt identifică mașina: anul de model, fabrica și numărul de serie.", 9, 17],
];
const PLACES = [["În talon", "La rubrica E din certificatul de înmatriculare."], ["La baza parbrizului", "Pe o plăcuță vizibilă din exterior, de obicei pe partea șoferului."], ["Pe stâlpul ușii", "Pe eticheta producătorului, lângă presiunea din anvelope."], ["Pe caroserie", "Ștanțată în metal, sub capotă sau sub mocheta din dreapta. Locul diferă după marcă."]];
const CHECKS = [["Compară toate seriile", "Seria din talon, de pe parbriz și de pe caroserie trebuie să fie identice, fără urme de intervenție."], ["Cere istoricul de kilometri", "RAR păstrează rulajele citite la inspecții. Compară-le cu bordul și cu facturile de service."], ["Verifică ITP și RCA", "Cere documentele și verifică dacă sunt valabile la data la care ridici mașina."], ["Caută daune și service", "Cere facturi și dosare de daună. O reprezentanță poate confirma intervențiile făcute în rețea."], ["Mergi la o inspecție", "Un service ales de tine măsoară vopseaua, citește erorile și verifică mașina pe elevator."], ["Verifică vânzătorul", "Numele din talon trebuie să fie al vânzătorului sau al celui care l-a împuternicit prin procură."]];

export default function VinCheck() {
  const { live } = useStore(); const [v, setV] = useState(""), [vin, setVin] = useState(""), [err, setErr] = useState("");
  const car = vin ? live.find((c) => c.vin === vin) : undefined, typed = cleanVin(v).slice(0, 17), d = vin ? vinDetails(vin) : null;
  const run = (raw: string) => { const x = cleanVin(raw); if (!validVin(x)) { setVin(""); return setErr(`Seria trebuie să aibă 17 litere și cifre, fără I, O sau Q. Ai introdus ${x.length}.`); } setErr(""); setVin(x); };
  return <div className="page">
    <div className="wrap duo">
      <div className="stack" style={{ gap: 28 }}><div className="stack"><h1>Verificare VIN</h1><p className="lead">Scrie seria de șasiu și vezi ce spune fiecare caracter despre mașină.</p></div>
        <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); run(v); }}>
          <label className="field">Serie VIN<input className="vin-in" value={v} onChange={(e) => setV(e.target.value)} maxLength={24} autoComplete="off" spellCheck={false} aria-invalid={!!err} aria-describedby="vin-e" /><span id="vin-e" className={err ? "err" : "hint"} role={err ? "alert" : undefined}>{err || `${typed.length} din 17 caractere`}</span></label>
          <div className="row"><button className="btn">Verifică seria</button><button type="button" className="btn line" onClick={() => { setV("WP0ZZZ99ZPS000101"); run("WP0ZZZ99ZPS000101"); }}>Încearcă un exemplu</button></div>
        </form></div>
      <div className="vin" role="img" aria-label="Structura seriei: 3 caractere pentru producător, 6 pentru model, 8 pentru exemplar">
        <div className="vin-row">{Array.from({ length: 17 }, (_, i) => <span key={i} className={`${i < 3 ? "a" : i < 9 ? "b" : "c"} ${typed[i] ? "on" : ""}`}>{typed[i] ?? i + 1}</span>)}</div>
        <div className="vin-key">{PARTS.map(([k, t, x, a, b]) => <div key={k} className={k}><strong>{t}</strong><span className="soft small num">Caracterele {a + 1}-{b}</span><p className="soft">{x}</p></div>)}</div>
      </div>
    </div>
    <div aria-live="polite">{d && <section className="wrap band"><div className="head"><div><h2 className="num">{vin}</h2><p className="soft">Formatul este corect. Datele de mai jos sunt citite din serie, nu dintr-un registru.</p></div></div>
      <dl className="specs">{[["Producător", d.make ?? "Necunoscut în lista noastră"], ["Regiune", d.region ?? "Necunoscută"], ["Cod producător", vin.slice(0, 3)], ["Descriere model", vin.slice(3, 9)], ["An de model posibil", d.year ?? "Nu este indicat"], ["Cod fabrică", vin[10]], ["Număr de serie", vin.slice(11)], ["Anunț pe site", car ? carName(car) : "Niciunul"]].map(([k, x]) => <div key={k}><dt>{k}</dt><dd className="num">{x}</dd></div>)}</dl>
      <p className="note wait" style={{ marginTop: 24 }}>Istoricul de daune, furt și kilometri vine de la un furnizor extern, care nu este conectat încă. Mărcile europene nu sunt obligate să scrie anul în serie, deci confirmă-l din talon.</p>
      {car && <div className="grid" style={{ marginTop: 32 }}><CarCard car={car} /></div>}</section>}</div>
    <section className="wrap band"><h2>Unde găsești seria</h2><ul className="trust four">{PLACES.map(([t, x]) => <li key={t}><h3>{t}</h3><p className="soft">{x}</p></li>)}</ul></section>
    <section className="tint"><div className="wrap band"><div className="head"><div><h2>Înainte să plătești</h2><p className="lead">Seria e doar începutul. Verificările de mai jos te feresc de cele mai scumpe surprize.</p></div></div><ol className="checks">{CHECKS.map(([t, x]) => <li key={t}><h3>{t}</h3><p className="soft">{x}</p></li>)}</ol></div></section>
    <Faq items={[["De ce nu apar I, O și Q într-o serie?", "Se confundă ușor cu cifrele 1 și 0, așa că standardul le exclude. Dacă ți se pare că vezi una, este aproape sigur o cifră."], ["Pot afla kilometrii reali din serie?", "Nu. Seria doar identifică mașina. Rulajul se află din inspecții, facturi de service și baze de date care păstrează citirile."], ["Este sigur să public seria în anunț?", "Seria se vede oricum prin parbriz și ajută cumpărătorul să verifice mașina. Nu publica însă talonul sau cartea de identitate a mașinii."], ["Ce fac dacă seriile nu se potrivesc?", "Nu plăti și nu semna nimic. Cere explicații scrise și verifică mașina la RAR înainte să mergi mai departe."]]} />
    <section className="wrap band"><div className="panel wide"><div className="stack" style={{ gap: 8 }}><h2>Vinzi o mașină?</h2><p className="soft">Un anunț cu seria completată răspunde din start la prima întrebare a cumpărătorilor.</p></div><Link className="btn" href="/vinde">Adaugă anunț</Link></div></section>
  </div>;
}
