"use client";
import Link from "next/link";
import { useState } from "react";
import { checks, NOT_CHECKED } from "@/lib/checks";
import type { Car } from "@/lib/data";
import { grouped } from "@/lib/equipment";
import { eur, km, kw, monthly, num, plural, showMonth, VAT } from "@/lib/format";
import { LIVE, phoneOf, useLive } from "@/lib/live";
import { SITE } from "@/lib/site";
import { actions, BID_STEP, topBid, useStore } from "@/lib/store";
import CarCard, { carName, FavButton } from "./CarCard";
import Ask from "./Ask";
import Countdown, { useLeft } from "./Countdown";
import { LoadError } from "./LiveAccount";
import Finance from "./Finance";
import Lei from "./Lei";
import Photo from "./Photo";
import Select from "./Select";
import VinHistory from "./VinHistory";

export default function Detail({ id }: { id: string }) {
  const { allCars, live, role, me, ready, dealers } = useStore(), { error } = useLive();
  const [shot, setShot] = useState(0);
  const car = allCars.find((c) => c.id === id);
  if (!car && !ready) return <div className="wrap page"><p role="status">Se încarcă anunțul.</p></div>;
  const mine = car && me?.id === car.sellerId;
  if (!car && error) return <div className="wrap page"><LoadError /></div>;
  if (!car || (car.status !== "activ" && car.status !== "vandut" && !mine && role !== "admin"))
    return <div className="wrap page"><div className="empty"><h1>Anunțul nu este disponibil</h1><p className="lead">A fost retras sau așteaptă aprobarea unui administrator.</p><Link className="btn" href="/masini">Vezi mașinile disponibile</Link></div></div>;
  const name = carName(car), dealer = dealers.find((d) => d.id === car.sellerId);
  const near = live.filter((c) => c.id !== id).sort((a, b) => Number(b.body === car.body) - Number(a.body === car.body) || Math.abs(a.price - car.price) - Math.abs(b.price - car.price)).slice(0, 3);
  const specs: [string, string | undefined][] = [["An fabricație", String(car.year)], ["Prima înmatriculare", showMonth(car.firstReg)], ["Kilometri", km(car.km)], ["Putere", `${car.hp} CP (${kw(car.hp)} kW)`], ["Cilindree", car.cc ? `${num(car.cc)} cm³` : undefined], ["Combustibil", car.fuel], ["Cutie de viteze", car.gearbox], ["Tracțiune", car.drive], ["Normă de poluare", car.euro], ["Caroserie", car.body], ["Culoare", car.color], ["Proprietari", car.owners ? String(car.owners) : undefined], ["Serie VIN", car.vin]];
  const state: [string, string | undefined][] = [["Istoric de service", car.service], ["Daune", car.damage], ["ITP valabil până în", showMonth(car.itp)], ["Garanție până în", showMonth(car.warranty)]];
  const full = (x: [string, string | undefined][]) => x.filter((r): r is [string, string] => !!r[1]), eq = grouped(car.equipment ?? []), many = car.photos.length;
  const step = (n: number) => setShot((s) => (s + n + many) % many);
  return (
    <>
      <div className="gallery"><Photo id={car.photos[shot] ?? car.photos[0]} alt={`${name}, fotografia ${shot + 1}`} eager />
        {many > 1 && <div className="wrap arrows"><button aria-label="Fotografia anterioară" onClick={() => step(-1)}>{ARROW}</button><span className="num" aria-live="polite">{shot + 1} / {many}</span><button aria-label="Fotografia următoare" onClick={() => step(1)}>{ARROW}</button></div>}
        {car.photos.length > 1 && <div className="thumbs">{car.photos.map((p, i) => <button key={i} aria-pressed={i === shot} aria-label={`Fotografia ${i + 1}`} onClick={() => setShot(i)}><Photo id={p} alt="" sizes="92px" /></button>)}</div>}
      </div>
      <div className="wrap detail">
        <div>
          <header><h1>{name}</h1><p className="lead">{car.year}, {car.city}</p></header>
          <section aria-label="Pe scurt"><dl className="big num"><div><dt>Putere</dt><dd>{car.hp} CP</dd></div>{car.accel && <div><dt>0-100 km/h</dt><dd>{car.accel.toFixed(1).replace(".", ",")} s</dd></div>}<div><dt>Rulaj</dt><dd>{num(car.km)} km</dd></div></dl></section>
          <section><h2>Despre mașină</h2><p style={{ maxWidth: "65ch", fontSize: "1.1rem", whiteSpace: "pre-line" }}>{car.text || "Vânzătorul nu a adăugat o descriere."}</p>
            <dl className="specs">{specs.map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl></section>
          {eq.length > 0 && <section><h2>Dotări</h2><div className="equip">{eq.map(([t, x]) => <div key={t}><h3>{t}</h3><ul className="ticks">{x.map((e) => <li key={e}>{e}</li>)}</ul></div>)}</div></section>}
          {full(state).length > 0 && <section><div><h2>Stare</h2><p className="soft" style={{ marginTop: 6 }}>Declarată de vânzător. Cere dovezile la vizionare.</p></div><dl className="specs">{full(state).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl></section>}
          <section><div><h2>Verificări automate</h2><p className="soft" style={{ marginTop: 6 }}>Făcute doar din datele anunțului.</p></div><ul className="proof">{checks(car).map((c) => <li key={c.title}><div><strong>{c.title}</strong><p className="soft">{c.text}</p></div><span className={`tag ${c.state === "ok" ? "ok" : c.state === "atentie" ? "bad" : "wait"}`}>{c.state === "ok" ? "Se potrivește" : c.state === "atentie" ? "Atenție" : "Neclar"}</span></li>)}</ul>
            <p className="note">Nu verificăm: {NOT_CHECKED.map((x) => x[0].toLowerCase() + x.slice(1)).join(", ")}. Cere certificatul RAR Auto-Pass și o inspecție.</p></section>
          <section><div className="row between"><h2>Istoric</h2>{car.history && <span className="tag">Date demo</span>}</div>
            {car.history ? <ol className="time">{car.history.map((x, i) => <li key={i}><strong className="num">{x.year}</strong><span>{x.text}</span><span className="num soft">{km(x.km)}</span></li>)}</ol>
              : LIVE && car.vin && !car.example ? <VinHistory vin={car.vin} /> : <p className="soft">Istoricul nu a fost încă adăugat. Cere-i vânzătorului facturile de service.</p>}</section>
          {!car.auction && <section id="rata"><h2>Calculează rata</h2><Finance key={car.price} price={car.price} /></section>}
          <section><h2>Vânzător</h2><div className="row between"><div><p style={{ fontSize: "1.2rem", fontWeight: 540 }}>{car.sellerName}</p><p className="soft">{dealer ? `Dealer din ${dealer.city}, din ${dealer.since}` : car.sellerKind === "juridic" ? "Persoană juridică" : "Persoană fizică"}</p></div>
            <div className="row">{car.sellerVerified && <span className="tag ok">Vânzător verificat</span>}{dealer && <><span className={`tag ${dealer.verified ? "ok" : "wait"}`}>{dealer.verified ? "Verificat" : "În verificare"}</span><Link className="link" href={`/dealeri/${dealer.id}`}>Vezi stocul</Link></>}</div></div></section>
        </div>
        <aside className="buy">
          <div className="row between" style={{ flexWrap: "nowrap", alignItems: "start" }}>
            {car.auction ? <AuctionHead car={car} /> : <div><p className="soft small">{car.status === "vandut" ? "Vândută" : "Preț"}</p><p className="amount num">{eur(car.price)}</p>{car.vat && <p className="num" style={{ marginTop: 6 }}>{eur(car.price / (1 + VAT))} fără TVA, deductibil</p>}<Lei eur={car.price} />{car.status !== "vandut" && <a className="link small num" href="#rata">Rată de {eur(monthly(car.price, 25, 20, 48, 8.5))} pe lună</a>}</div>}
            <FavButton id={car.id} name={name} />
          </div>
          {car.hidden && <p className="note bad">Ascuns de pe site, deoarece contul vânzătorului este suspendat.</p>}
          {car.status === "in_asteptare" && <p className="note wait">Previzualizare. Anunțul așteaptă aprobarea.</p>}
          {car.status === "respins" && <p className="note wait">Anunț respins: {car.rejectReason}</p>}
          {car.status === "vandut" ? <p className="note">Mașina a fost vândută.</p> : mine ? <><p className="note">Acesta este anunțul tău.</p><Link className="btn line" href="/cont">Administrează anunțul</Link></>
            : car.example ? <p className="note">Anunț de exemplu. Mașina și vânzătorul sunt fictivi.</p>
            : LIVE ? car.status === "activ" && <Phone id={car.id} whatsapp={car.whatsapp} name={name} /> : car.status === "activ" && <>{car.auction && <BidForm car={car} />}<Contact car={car} /></>}
          <Sheet car={car} name={name} specs={full(specs)} state={full(state)} />
        </aside>
      </div>
      <section className="wrap section"><h2 style={{ marginBottom: 32 }}>Mașini apropiate</h2><div className="grid">{near.map((c) => <CarCard key={c.id} car={c} />)}</div></section>
    </>
  );
}
const ARROW = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>;
function Sheet({ car, name, specs, state }: { car: Car; name: string; specs: [string, string][]; state: [string, string][] }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const pdf = async () => { setBusy(true); setMsg(""); try { const { carPdf } = await import("@/lib/pdf"); const { doc, file } = await carPdf(car, name, specs, state); doc.save(file); } catch { setMsg("Fișa nu a putut fi creată. Încearcă din nou."); } setBusy(false); };
  const share = async () => { const url = location.href; if (navigator.share) { try { await navigator.share({ title: name, url }); } catch { /* renunțat */ } return; } try { await navigator.clipboard.writeText(url); setMsg("Linkul a fost copiat."); } catch { setMsg(url); } };
  return <div className="sheet"><button className="btn line wide" disabled={busy} onClick={() => void pdf()}>{busy ? "Se pregătește fișa" : "Descarcă fișa PDF"}</button><button className="btn line wide" onClick={() => void share()}>Trimite anunțul</button><p className="small soft" role="status">{msg || `${plural(car.photos.length, "fotografie", "fotografii")} în anunț`}</p><Link className="link small" href={`/contact?anunt=${car.id}`}>Semnalează anunțul</Link></div>;
}
function Phone({ id, whatsapp, name }: { id: string; whatsapp?: boolean; name: string }) {
  const [tel, setTel] = useState(""), [err, setErr] = useState(false);
  return tel ? <><a className="btn num" href={`tel:${tel}`}>{tel}</a>{whatsapp && <a className="btn line" target="_blank" rel="noreferrer" href={`https://wa.me/${tel.replace(/^(\+|00)/, "").replace(/^0/, "40")}?text=${encodeURIComponent(`Bună ziua, mă interesează ${name} de pe ${SITE.name}.`)}`}>Scrie pe WhatsApp</a>}</> : <><button className="btn" onClick={async () => { const t = await phoneOf(id); setTel(t); setErr(!t); }}>Arată telefonul</button>{err && <p className="err" role="alert">Telefonul nu a putut fi încărcat. Încearcă din nou.</p>}</>;
}
function AuctionHead({ car }: { car: Car }) {
  const { bids } = useStore(); const b = bids[car.id] ?? [];
  return <div><p className="soft small">{b.length ? "Oferta ta, cea mai mare" : "Preț de pornire"}</p><p className="amount num">{eur(topBid(car, bids))}</p><p className="num" style={{ marginTop: 8 }}><Countdown car={car} /></p></div>;
}
function BidForm({ car }: { car: Car }) {
  const { bids } = useStore(); const left = useLeft(car);
  const min = topBid(car, bids) + BID_STEP;
  const [v, setV] = useState(""), [err, setErr] = useState(""), [offer, setOffer] = useState(0);
  if (left === 0) return <p className="note">Licitația s-a încheiat. Poți contacta vânzătorul.</p>;
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); const n = v ? +v : min;
    if (!Number.isInteger(n) || n < min) return setErr(`Oferta minimă este ${eur(min)}.`);
    if (n > car.price * 2) return setErr("Suma pare greșită. Verifică numărul de zerouri.");
    setErr(""); setOffer(n);
  };
  const send = () => { setErr(actions.bid(car.id, offer) ? "" : "Oferta nu a putut fi salvată în browser."); setV(""); };
  return <><Ask open={offer > 0} title={`Licitezi ${eur(offer)}?`} text={`${carName(car)}. Oferta este demonstrativă și nu te obligă la nimic.`} yes="Trimite oferta" onYes={send} onClose={() => setOffer(0)} /><form className="stack" onSubmit={submit} noValidate><label className="field">Oferta ta, în euro<input inputMode="numeric" value={v} placeholder={String(min)} aria-invalid={!!err} aria-describedby="bid-e" onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} /><span id="bid-e" className={err ? "err" : "hint"} role={err ? "alert" : undefined}>{err || `Minimum ${eur(min)}. Ofertele sunt demonstrative.`}</span></label><button className="btn">Licitează</button></form></>;
}
function Contact({ car }: { car: Car }) {
  const [mode, setMode] = useState<"" | "mesaj" | "vizionare">(""), [tel, setTel] = useState(false), [done, setDone] = useState(""), [err, setErr] = useState("");
  const today = new Date().toLocaleDateString("sv-SE");
  const days = Array.from({ length: 21 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return [d.toLocaleDateString("sv-SE"), i === 0 ? "Azi" : i === 1 ? "Mâine" : d.toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" })] as [string, string]; });
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? "").trim();
    if (s("name").length < 2) return setErr("Scrie numele tău.");
    if (!/^(\+40|0040|0)\d{9}$/.test(s("phone").replace(/[\s.-]/g, ""))) return setErr("Scrie un număr de telefon românesc, de exemplu 07xx xxx xxx.");
    if (mode === "vizionare" && (!s("date") || s("date") < today)) return setErr("Alege ziua vizionării.");
    if (!mode) return;
    if (!actions.addLead({ carId: car.id, kind: mode, name: s("name"), phone: s("phone"), text: s("text"), date: s("date") || undefined })) return setErr("Mesajul nu a putut fi salvat în browser.");
    setErr(""); setDone(mode === "mesaj" ? "Mesaj salvat în demo. Apare în contul vânzătorului." : "Cerere de vizionare salvată în demo. Apare în contul vânzătorului."); setMode("");
  };
  return (
    <div className="stack" style={{ gap: 12 }}>
      {done && <p className="note ok" role="status">{done}</p>}
      {mode ? (
        <form className="stack" onSubmit={submit} noValidate>
          <h3>{mode === "mesaj" ? "Trimite un mesaj" : "Programează o vizionare"}</h3>
          <label className="field">Nume<input name="name" autoComplete="name" autoFocus /></label>
          <label className="field">Telefon<input name="phone" type="tel" autoComplete="tel" /></label>
          {mode === "vizionare" && <Select name="date" label="Ziua preferată" options={[["", "Alege ziua"], ...days]} />}
          <label className="field">Mesaj<textarea name="text" defaultValue={mode === "mesaj" ? `Bună ziua, mai este disponibilă mașina ${carName(car)}?` : ""} /></label>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn">{mode === "mesaj" ? "Trimite mesajul" : "Cere vizionarea"}</button><button type="button" className="link" onClick={() => { setMode(""); setErr(""); }}>Renunță</button>
        </form>
      ) : <>
        <button className={`btn ${car.auction ? "line" : ""}`} onClick={() => { setMode("vizionare"); setDone(""); }}>Programează o vizionare</button>
        <button className="btn line" onClick={() => { setMode("mesaj"); setDone(""); }}>Trimite mesaj</button>
        {tel ? <a className="btn line num" href={`tel:${car.phone.replace(/\s/g, "")}`}>{car.phone}</a> : <button className="btn line" onClick={() => setTel(true)}>Arată telefonul</button>}
      </>}
    </div>
  );
}
