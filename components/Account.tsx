"use client";
import Link from "next/link";
import { useState } from "react";
import type { Car, Status } from "@/lib/data";
import { eur, plural } from "@/lib/format";
import { actions, currentSeller, useStore } from "@/lib/store";
import { carName } from "./CarCard";
import Import from "./Import";
import Photo from "./Photo";
import Tabs from "./Tabs";
export const STATUS: Record<Status, [string, string]> = { activ: ["Activ", "ok"], in_asteptare: ["Așteaptă aprobarea", "wait"], respins: ["Respins", "bad"], vandut: ["Vândut", ""] };
export const StatusTag = ({ s }: { s: Status }) => <span className={`tag ${STATUS[s][1]}`}>{STATUS[s][0]}</span>;

export default function Account() {
  const { role, allCars, leads, deals } = useStore(); const me = currentSeller(role); const [tab, setTab] = useState("anunturi"), [msg, setMsg] = useState("");
  if (!me) return <div className="wrap page"><div className="empty"><h1>Contul meu</h1><p className="lead">Alege un cont demo. Autentificarea reală vine în etapa următoare.</p><div className="row"><button className="btn" onClick={() => actions.setRole("fizic")}>Intră ca persoană fizică</button><button className="btn line" onClick={() => actions.setRole("dealer")}>Intră ca dealer</button></div></div></div>;
  const mine = allCars.filter((c) => c.sellerId === me.id), inbox = leads.filter((l) => mine.some((c) => c.id === l.carId)), deal = role === "dealer" ? deals[me.id] : null;
  const promoted = mine.filter((c) => c.promoted && c.status === "activ").length, used = mine.filter((c) => c.status === "activ" || c.status === "in_asteptare").length;
  const promote = (c: Car) => { if (!c.promoted && deal && promoted >= deal.promoted) return setMsg(`Contractul include ${plural(deal.promoted, "anunț promovat", "anunțuri promovate")}. Oprește unul sau cere mai multe.`); setMsg(""); actions.patchCar(c.id, { promoted: !c.promoted }); };
  return <div className="wrap page"><div className="head"><div><h1>{me.name}</h1><p className="soft">{role === "dealer" ? "Cont de dealer" : "Persoană fizică"}</p></div><Link className="btn" href="/vinde">Adaugă anunț</Link></div>
    <Tabs value={tab} set={(t) => { setTab(t); setMsg(""); }} items={[["anunturi", `Anunțuri (${mine.length})`], ["mesaje", `Mesaje (${inbox.length})`], ...(deal ? [["contract", "Contract"], ["import", "Import stoc"]] as [string, string][] : [])]} />
    <h2 className="sr">{{ anunturi: "Anunțurile mele", mesaje: "Mesaje", contract: "Contract", import: "Import stoc" }[tab]}</h2>
    {msg && <p className="note wait" role="alert">{msg}</p>}
    {tab === "anunturi" && (mine.length ? mine.map((c) => <div className="item" key={c.id}><Photo id={c.photos[0]} alt="" sizes="132px" /><div><h3><Link href={`/masini/${c.id}`}>{carName(c)}</Link></h3><p className="num">{c.auction ? `Licitație de la ${eur(c.auction.start)}` : eur(c.price)}</p><StatusTag s={c.status} />{c.status === "respins" && <p className="err">Motiv: {c.rejectReason}</p>}</div>
      <div className="row">{c.status === "activ" && <>{deal && <button className="btn line sm" aria-pressed={!!c.promoted} onClick={() => promote(c)}>{c.promoted ? "Oprește promovarea" : "Promovează"}</button>}<button className="btn line sm" onClick={() => actions.patchCar(c.id, { status: "vandut", promoted: false })}>Marchează vândută</button></>}{c.status === "vandut" && <button className="btn line sm" onClick={() => actions.patchCar(c.id, { status: "activ" })}>Repune la vânzare</button>}{c.status === "respins" && <button className="btn line sm" onClick={() => actions.patchCar(c.id, { status: "in_asteptare", rejectReason: undefined })}>Retrimite</button>}</div></div>) : <div className="empty"><h2>Nu ai niciun anunț</h2><Link className="btn" href="/vinde">Adaugă anunț</Link></div>)}
    {tab === "mesaje" && (inbox.length ? inbox.map((l) => <div className="item" key={l.id} style={{ gridTemplateColumns: "1fr auto" }}><div><h3>{l.name}</h3><p className="soft">{l.kind === "vizionare" ? `Vizionare pe ${l.date!.split("-").reverse().join(".")}` : "Mesaj"}, {carName(allCars.find((c) => c.id === l.carId)!)}</p>{l.text && <p>{l.text}</p>}</div><a className="btn line sm num" href={`tel:${l.phone}`}>{l.phone}</a></div>) : <div className="empty"><h2>Niciun mesaj încă</h2><p className="soft">Mesajele și cererile de vizionare de la cumpărători apar aici.</p></div>)}
    {tab === "contract" && deal && <><dl className="specs"><div><dt>Model</dt><dd>{deal.model[0].toUpperCase() + deal.model.slice(1)}</dd></div>{deal.model === "abonament" && <div><dt>Abonament lunar</dt><dd>{eur(deal.fee)}</dd></div>}{deal.model === "comision" && <div><dt>Comision la vânzare</dt><dd>{String(deal.commission).replace(".", ",")}%</dd></div>}<div><dt>Anunțuri folosite</dt><dd className="num">{used} din {deal.limit}</dd></div><div><dt>Promovate folosite</dt><dd className="num">{promoted} din {deal.promoted}</dd></div></dl>{deal.note && <p className="note" style={{ marginTop: 24 }}>{deal.note}</p>}</>}
    {tab === "import" && deal && <Import seller={me} room={Math.max(0, deal.limit - used)} />}</div>;
}
