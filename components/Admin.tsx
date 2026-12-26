"use client";
import Link from "next/link";
import { useState } from "react";
import type { Car, Deal } from "@/lib/data";
import { eur, km, plural } from "@/lib/format";
import { actions, useStore } from "@/lib/store";
import { StatusTag } from "./Account";
import { carName } from "./CarCard";
import Photo from "./Photo";
import Select from "./Select";
import Tabs from "./Tabs";

export default function Admin() {
  const { role, allCars, dealers, deals, leads } = useStore(); const [tab, setTab] = useState("aprobare");
  if (role !== "admin") return <div className="wrap page"><div className="empty"><h1>Administrare</h1><p className="lead">Pagina e pentru administratori. În prototip poți intra direct, fără parolă.</p><button className="btn" onClick={() => actions.setRole("admin")}>Intră ca administrator</button></div></div>;
  const wait = allCars.filter((c) => c.status === "in_asteptare"), fees = dealers.reduce((a, d) => a + (deals[d.id].model === "abonament" ? deals[d.id].fee : 0), 0);
  return <div className="wrap page"><div className="head"><h1>Administrare</h1></div>
    <dl className="big num" style={{ marginBottom: 44 }}><div><dt>De aprobat</dt><dd>{wait.length}</dd></div><div><dt>Anunțuri active</dt><dd>{allCars.filter((c) => c.status === "activ").length}</dd></div><div><dt>Mesaje și vizionări</dt><dd>{leads.length}</dd></div><div><dt>Abonamente pe lună</dt><dd>{eur(fees)}</dd></div></dl>
    <Tabs value={tab} set={setTab} items={[["aprobare", `De aprobat (${wait.length})`], ["dealeri", "Contracte dealeri"], ["toate", "Toate anunțurile"]]} />
    <h2 className="sr">{{ aprobare: "Anunțuri de aprobat", dealeri: "Contracte dealeri", toate: "Toate anunțurile" }[tab]}</h2>
    {tab === "aprobare" && (wait.length ? wait.map((c) => <Review key={c.id} car={c} />) : <div className="empty"><h2>Totul este verificat</h2><p className="soft">Anunțurile noi apar aici înainte de publicare.</p></div>)}
    {tab === "dealeri" && <div className="stack" style={{ gap: 28 }}>{dealers.map((d) => <DealForm key={d.id} id={d.id} name={d.name} city={d.city} verified={d.verified} deal={deals[d.id]} active={allCars.filter((c) => c.sellerId === d.id && c.status === "activ").length} />)}</div>}
    {tab === "toate" && <div className="tablewrap"><table className="num"><thead><tr><th>Mașină</th><th>Vânzător</th><th>Preț</th><th>Stare</th></tr></thead><tbody>{allCars.map((c) => <tr key={c.id}><td><Link className="link" href={`/masini/${c.id}`}>{carName(c)}</Link></td><td>{c.sellerName}</td><td>{eur(c.price)}</td><td><StatusTag s={c.status} /></td></tr>)}</tbody></table></div>}
  </div>;
}
function Review({ car }: { car: Car }) {
  const [no, setNo] = useState(false), [why, setWhy] = useState("");
  return <div className="item"><Photo id={car.photos[0]} alt="" sizes="132px" /><div><h3><Link href={`/masini/${car.id}`}>{carName(car)}</Link></h3><p className="num soft">{car.year}, {km(car.km)}, {eur(car.price)}{car.auction ? ", licitație" : ""}</p><p className="soft small">{car.sellerName}, {car.sellerKind === "juridic" ? "persoană juridică" : "persoană fizică"}, {plural(car.photos.length, "fotografie", "fotografii")}{car.vin ? "" : ", fără VIN"}</p></div>
    {no ? <form className="row" onSubmit={(e) => { e.preventDefault(); if (why.trim()) actions.patchCar(car.id, { status: "respins", rejectReason: why.trim() }); }}><label className="field">Motivul respingerii<input value={why} autoFocus onChange={(e) => setWhy(e.target.value)} /></label><div className="row" style={{ alignSelf: "end" }}><button className="btn sm" disabled={!why.trim()}>Respinge</button><button type="button" className="btn line sm" onClick={() => setNo(false)}>Renunță</button></div></form>
      : <div className="row"><button className="btn sm" onClick={() => actions.patchCar(car.id, { status: "activ", createdAt: Date.now() })}>Aprobă</button><button className="btn line sm" onClick={() => setNo(true)}>Respinge</button></div>}</div>;
}
function DealForm({ id, name, city, verified, deal, active }: { id: string; name: string; city: string; verified: boolean; deal: Deal; active: number }) {
  const [d, setD] = useState(deal), [saved, setSaved] = useState(false);
  const up = (p: Partial<Deal>) => { setD({ ...d, ...p }); setSaved(false); };
  const n = (k: "fee" | "commission" | "limit" | "promoted", label: string, max: number, step = 1) => <label className="field">{label}<input type="number" min={0} max={max} step={step} value={d[k]} onChange={(e) => up({ [k]: Math.min(max, Math.max(0, +e.target.value || 0)) })} /></label>;
  return <section className="panel" style={{ justifyItems: "stretch" }}><div className="row between"><div><h3>{name}</h3><p className="soft">{city}, {plural(active, "anunț activ", "anunțuri active")}</p></div><div className="row"><span className={`tag ${verified ? "ok" : "wait"}`}>{verified ? "Verificat" : "CUI neverificat"}</span><button className="btn line sm" onClick={() => actions.verify(id, !verified)}>{verified ? "Retrage verificarea" : "Confirmă firma"}</button></div></div>
    <form className="form" onSubmit={(e) => { e.preventDefault(); setSaved(actions.setDeal(id, d)); }}>
      <Select label="Model comercial" value={d.model} onChange={(v) => up({ model: v as Deal["model"] })} options={[["abonament", "Abonament lunar"], ["comision", "Comision la vânzare"], ["gratuit", "Gratuit"]]} />
      {d.model === "abonament" ? n("fee", "Preț pe lună, în euro", 100000) : d.model === "comision" ? n("commission", "Comision, în procente", 100, 0.1) : <span />}
      {n("limit", "Limită de anunțuri", 10000)}{n("promoted", "Anunțuri promovate incluse", 1000)}
      <label className="field full">Notă contract<input value={d.note} onChange={(e) => up({ note: e.target.value })} /></label>
      <div className="row full"><button className="btn">Salvează contractul</button>{saved && <span role="status">Salvat</span>}</div></form></section>;
}
