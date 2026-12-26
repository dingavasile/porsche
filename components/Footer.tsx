"use client";
import Link from "next/link";
import { useState } from "react";
import Ask from "./Ask";
import { SITE } from "@/lib/site";
import { LIVE } from "@/lib/live";
import { actions } from "@/lib/store";
const COLS: [string, [string, string][]][] = [
  ["Cumpără", [["/masini", "Toate mașinile"], ["/licitatii", "Licitații"], ["/dealeri", "Dealeri"], ["/favorite", "Favorite și comparație"]]],
  ["Vinde", [["/vinde", "Adaugă anunț"], ["/cont", "Contul meu"], ["/admin", "Administrare"]]],
  ["Instrumente", [["/finantare", "Calculator de rate"], ["/verificare-vin", "Verificare VIN"], ["/credite-foto", "Credite foto"]]],
  ["Informații", [["/contact", "Contact și sesizări"], ["/termeni", "Termeni și condiții"], ["/confidentialitate", "Confidențialitate"]]],
];
export default function Footer() {
  const [ask, setAsk] = useState(false);
  return (
    <footer className="foot"><div className="wrap">
      <div className="cols">
        <div className="stack"><span className="logo">{SITE.name}</span><p className="soft" style={{ maxWidth: "38ch" }}>{SITE.description}</p></div>
        {COLS.map(([t, l]) => <div key={t}><h2 style={{ fontSize: "1rem", letterSpacing: 0, marginBottom: 8 }}>{t}</h2><ul>{l.map(([h, x]) => <li key={h}><Link href={h}>{x}</Link></li>)}</ul></div>)}
      </div>
      <div className="end row between soft small">
        <p>{LIVE ? "Site în testare, cu unele anunțuri de exemplu." : "Prototip cu anunțuri, dealeri și date demo."} Fără legătură cu mărcile auto menționate.</p>
        <a className="link" href="https://reclamatiisal.anpc.ro" target="_blank" rel="noreferrer">ANPC, soluționarea alternativă a litigiilor</a>
        {!LIVE && <button className="link" onClick={() => setAsk(true)}>Resetează demo</button>}
        <Ask open={ask} title="Resetezi demo-ul?" text="Se șterg anunțurile, ofertele, mesajele și favoritele adăugate de tine în acest browser." yes="Resetează" onYes={() => actions.reset()} onClose={() => setAsk(false)} />
      </div>
    </div></footer>
  );
}
