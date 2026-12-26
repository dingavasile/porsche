"use client";
import { useState } from "react";
import { BODIES, type Car, FUELS } from "@/lib/data";
import { eur, km, parseCsv, plain, plural } from "@/lib/format";
import { actions } from "@/lib/store";
import FilePick from "./FilePick";
type Row = { line: number; car?: Omit<Car, "id" | "createdAt" | "status">; error?: string; label: string };
const COLS = ["marca", "model", "versiune", "an", "km", "pret", "combustibil", "caroserie", "cutie", "putere", "culoare", "oras", "descriere"];
const REQUIRED = ["marca", "model", "an", "km", "pret", "combustibil", "caroserie", "putere", "oras"];
const SAMPLE = `${COLS.join(";")}\nBMW;M5;Competition;2022;31000;96500;benzina;sedan;automata;625;Negru;București;Prim proprietar, revizii la zi.\nVolvo;XC90;Recharge;2023;22000;74900;hibrid;suv;automata;455;Gri;București;Șapte locuri, garanție activă.`;
const numb = (s: string) => { const d = s.replace(/[\s.,€]|km|eur/gi, ""); return /^\d+$/.test(d) ? +d : NaN; };

export default function Import({ seller, room }: { seller: { id: string; name: string }; room: number }) {
  const [text, setText] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [err, setErr] = useState(""), [done, setDone] = useState("");
  const read = (src: string) => {
    setDone(""); setRows(null); const [head, ...body] = parseCsv(src.replace(/^\uFEFF/, "")); if (!head) return setErr("Fișierul este gol.");
    const idx = head.map(plain), miss = REQUIRED.filter((c) => !idx.includes(c)); if (miss.length) return setErr(`Lipsesc coloanele: ${miss.join(", ")}.`);
    if (!body.length) return setErr("Fișierul are doar capul de tabel."); setErr("");
    setRows(body.map((r, i) => {
      const g = (k: string) => r[idx.indexOf(k)] ?? "", fuel = FUELS.find((x) => plain(x) === plain(g("combustibil"))), shape = BODIES.find((x) => plain(x) === plain(g("caroserie")));
      const an = numb(g("an")), k = numb(g("km")), p = numb(g("pret")), hp = numb(g("putere")), label = `${g("marca")} ${g("model")} ${g("versiune")}`.trim() || "Fără nume";
      const error = !g("marca") || !g("model") ? "Lipsește marca sau modelul" : !(an >= 1900 && an <= new Date().getFullYear() + 1) ? "An greșit" : !(k >= 0) ? "Kilometri greșiți" : !(p >= 500) ? "Preț greșit" : !fuel ? "Combustibil necunoscut" : !shape ? "Caroserie necunoscută" : !(hp > 0) ? "Putere greșită" : !g("oras") ? "Lipsește orașul" : undefined;
      return { line: i + 2, label, error, car: error ? undefined : { make: g("marca"), model: g("model"), trim: g("versiune"), year: an, km: k, price: p, fuel: fuel!, body: shape!, hp, gearbox: plain(g("cutie")).startsWith("man") ? "Manuală" : "Automată", color: g("culoare") || "Nespecificată", city: g("oras"), text: g("descriere"), photos: [], phone: "0700 000 000", sellerId: seller.id, sellerName: seller.name, sellerKind: "juridic" } };
    }));
  };
  const good = rows?.filter((r) => r.car) ?? [];
  return <div className="stack narrow" style={{ gap: 24 }}><p>Coloane obligatorii: {REQUIRED.join(", ")}. Mai ai loc pentru {plural(room, "anunț", "anunțuri")} în contract.</p>
    <FilePick label="Fișier CSV" button="Alege fișierul" hint="Sau trage-l aici." accept=".csv,text/csv" onFiles={async ([x]) => { if (x) { const t = await x.text(); setText(t); read(t); } }} />
    <label className="field">Sau lipește conținutul<textarea value={text} spellCheck={false} onChange={(e) => { setText(e.target.value); setRows(null); }} /></label>
    <div className="row"><button className="btn" disabled={!text.trim()} onClick={() => read(text)}>Verifică stocul</button><button className="btn line" onClick={() => { setText(SAMPLE); read(SAMPLE); }}>Folosește un exemplu</button></div>
    {err && <p className="err" role="alert">{err}</p>}{done && <p className="note ok" role="status">{done}</p>}
    {rows && <><div className="tablewrap"><table className="num"><thead><tr><th>Rând</th><th>Mașină</th><th>An</th><th>Rulaj</th><th>Preț</th><th>Stare</th></tr></thead><tbody>{rows.map((r) => <tr key={r.line}><td>{r.line}</td><td>{r.label}</td><td>{r.car?.year}</td><td>{r.car && km(r.car.km)}</td><td>{r.car && eur(r.car.price)}</td><td>{r.error ? <span className="err">{r.error}</span> : <span className="tag ok">Corect</span>}</td></tr>)}</tbody></table></div>
      {good.length > room && <p className="err">Ai {plural(good.length, "mașină", "mașini")}, dar contractul mai permite doar {room}.</p>}
      <div><button className="btn" disabled={!good.length || good.length > room} onClick={() => { if (actions.addCars(good.map((r) => r.car!))) { setDone(`${plural(good.length, "mașină trimisă", "mașini trimise")} spre aprobare. Pozele nu se importă în prototip.`); setRows(null); setText(""); } else setErr("Browserul nu a putut salva stocul."); }}>Importă {plural(good.length, "mașină", "mașini")}</button></div></>}</div>;
}
