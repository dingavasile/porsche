"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BODIES, type Car, FUELS } from "@/lib/data";
import { cleanVin, eur, km, validCui, validVin } from "@/lib/format";
import { actions, currentSeller, useStore } from "@/lib/store";
import { BodyShape, Close, FuelIcon } from "./Icons";
import FilePick from "./FilePick";
import Photo from "./Photo";

const STEPS = ["Mașina", "Detalii", "Fotografii", "Preț și contact", "Verificare"];
const blank = { make: "", model: "", trim: "", year: "", km: "", fuel: "Benzină", body: "Coupe", gearbox: "Automată", hp: "", color: "", city: "", vin: "", owners: "1", text: "", kind: "fizic", name: "", cui: "", phone: "", type: "fix", price: "", days: "3" };
type F = typeof blank;
const MAKES = ["Porsche", "BMW", "Mercedes-AMG", "Audi", "Ferrari", "Bentley", "Land Rover"];
const COLORS: [string, string][] = [["Negru", "#15181a"], ["Gri", "#73797d"], ["Argintiu", "#c9ced1"], ["Alb", "#ffffff"], ["Albastru", "#23457a"], ["Roșu", "#a3271c"], ["Verde", "#1f4d3a"], ["Bej", "#cdbb9c"]];

/** Micșorează poza în browser, ca să încapă în stocarea demo. */
async function shrink(file: File): Promise<string> {
  const b = await createImageBitmap(file); const k = Math.min(1, 1000 / b.width);
  const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL("image/jpeg", 0.72);
}
function check(step: number, f: F): Partial<Record<keyof F, string>> {
  const e: Partial<Record<keyof F, string>> = {}, year = new Date().getFullYear();
  if (step === 0) { if (!f.make.trim()) e.make = "Scrie marca."; if (!f.model.trim()) e.model = "Scrie modelul."; if (!(+f.year >= 1900 && +f.year <= year + 1)) e.year = `Scrie un an între 1900 și ${year + 1}.`; if (f.km === "" || +f.km > 2e6) e.km = "Scrie rulajul în kilometri."; if (f.vin && !validVin(cleanVin(f.vin))) e.vin = "Seria are 17 litere și cifre, fără I, O sau Q."; }
  if (step === 1) { if (!(+f.hp > 0 && +f.hp < 3000)) e.hp = "Scrie puterea în cai putere."; if (!f.color.trim()) e.color = "Scrie culoarea."; if (!f.city.trim()) e.city = "Scrie orașul."; if (!(+f.owners >= 1 && +f.owners <= 50)) e.owners = "Scrie numărul de proprietari."; if (f.text.trim().length < 30) e.text = "Scrie cel puțin 30 de caractere despre mașină."; }
  if (step === 3) { if (!(+f.price >= 500)) e.price = "Scrie un preț de cel puțin 500 €."; if (f.name.trim().length < 2) e.name = "Scrie numele."; if (!/^(\+40|0040|0)\d{9}$/.test(f.phone.replace(/[\s.-]/g, ""))) e.phone = "Scrie un număr românesc, de exemplu 07xx xxx xxx."; if (f.kind === "juridic" && !validCui(f.cui)) e.cui = "CUI-ul nu este valid. Verifică cifrele."; }
  return e;
}
export default function Sell() {
  const sp = useSearchParams(); const { role, allCars, deals } = useStore(); const me = currentSeller(role);
  const [step, setStep] = useState(0), [f, setF] = useState<F>({ ...blank, kind: sp.get("tip") === "juridic" ? "juridic" : "fizic" });
  const [err, setErr] = useState<ReturnType<typeof check>>({}), [photos, setPhotos] = useState<string[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (me) setF((x) => ({ ...x, kind: me.kind, name: x.name || me.name })); }, [role]);
  const dealerLimit = role === "dealer" && me ? deals[me.id].limit : Infinity;
  const used = allCars.filter((c) => c.sellerId === me?.id && (c.status === "activ" || c.status === "in_asteptare")).length;
  const go = (n: number) => { setStep(n); setMsg(""); setTimeout(() => title.current?.focus(), 0); };
  const next = (e: React.FormEvent) => {
    e.preventDefault(); const x = check(step, f); setErr(x);
    if (Object.keys(x).length) { setTimeout(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 0); return; }
    if (step === 2 && !photos.length) return setMsg("Adaugă cel puțin o fotografie.");
    if (step < 4) return go(step + 1);
    if (used >= dealerLimit) return setMsg(`Ai atins limita de ${dealerLimit} anunțuri din contract. Cere administratorului o limită mai mare.`);
    const seller = me ?? { id: "p-demo", name: f.name };
    const car: Omit<Car, "id" | "createdAt" | "status"> = { make: f.make.trim(), model: f.model.trim(), trim: f.trim.trim(), year: +f.year, km: +f.km, fuel: f.fuel as Car["fuel"], body: f.body as Car["body"], gearbox: f.gearbox as Car["gearbox"], hp: +f.hp, color: f.color.trim(), city: f.city.trim(), vin: f.vin ? cleanVin(f.vin) : undefined, owners: +f.owners, text: f.text.trim(), price: +f.price, phone: f.phone, photos, sellerId: seller.id, sellerName: f.name.trim(), sellerKind: f.kind as Car["sellerKind"], auction: f.type === "licitatie" ? { start: +f.price, endsInHours: 0 } : undefined };
    if (car.auction) car.auction.endsInHours = +f.days * 24;
    if (!actions.addCars([car])) return setMsg("Browserul nu mai are loc pentru poze. Scoate câteva și încearcă din nou.");
    if (!me) actions.setRole("fizic");
    setDone(true);
  };
  const add = async (files: File[]) => {
    if (!files.length) return; setBusy(true); setMsg("");
    const room = 8 - photos.length, picked = [...files], out: string[] = []; let bad = 0;
    for (const x of picked.slice(0, room)) { try { out.push(await shrink(x)); } catch { bad++; } }
    setPhotos((p) => [...p, ...out]); setBusy(false);
    if (bad) setMsg("Unele fișiere nu sunt imagini pe care browserul le poate citi."); else if (picked.length > room) setMsg("Poți adăuga maximum 8 fotografii.");
  };
  const inp = (k: keyof F, label: string, o: { hint?: string; numeric?: boolean; full?: boolean; type?: string } = {}) =>
    <label className={`field ${o.full ? "full" : ""}`}>{label}<input value={f[k]} type={o.type} inputMode={o.numeric ? "numeric" : undefined} aria-invalid={!!err[k]} aria-describedby={`${k}-e`} onChange={(e) => setF({ ...f, [k]: o.numeric ? e.target.value.replace(/\D/g, "") : e.target.value })} /><span id={`${k}-e`} className={err[k] ? "err" : "hint"}>{err[k] ?? o.hint}</span></label>;
  const pick = (k: keyof F, label: string, opts: readonly (string | [string, string])[], lock?: boolean, art?: (v: string) => React.ReactNode) =>
    <fieldset className="field full" disabled={lock}><legend style={{ marginBottom: 8 }}>{label}</legend><div className={`choice ${art ? "art" : ""}`}>{opts.map((o) => { const [v, t] = typeof o === "string" ? [o, o] : o; return <label key={v}><input type="radio" name={k} checked={f[k] === v} onChange={() => setF({ ...f, [k]: v })} />{art?.(v)}{t}</label>; })}</div></fieldset>;
  if (done) return <div className="wrap page"><div className="empty"><h1>Anunțul a fost trimis</h1><p className="lead">Apare pe site după ce îl aprobă un administrator. În demo, îl poți aproba chiar tu din rolul Administrator.</p><div className="row"><Link className="btn" href="/cont">Vezi contul</Link><button className="btn line" onClick={() => { setF(blank); setPhotos([]); setStep(0); setDone(false); }}>Adaugă altă mașină</button></div></div></div>;
  const name = [f.make, f.model, f.trim].filter(Boolean).join(" ");
  const facts = [f.year, f.km && km(+f.km), f.hp && `${f.hp} CP`, f.fuel.toLowerCase()].filter(Boolean).join(", ");
  return <div>
    <section className="banner"><Photo id="1760040528216-ed7dc6eeb068" alt="" eager /><div className="wrap"><h1>Vinde mașina</h1><p>Cinci pași, iar anunțul prinde formă pe măsură ce completezi.</p></div></section>
    <div className="wrap page sell"><div>
    <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i <= step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{s}</li>)}</ol>
    <form ref={form} onSubmit={next} noValidate className="stack" style={{ gap: 28 }}>
      <h2 ref={title} tabIndex={-1} style={{ outline: "none" }}>{STEPS[step]}</h2>
      {step === 0 && <div className="form"><div className="full stack" style={{ gap: 10 }}><p className="field">Alege marca sau scrie-o mai jos</p><div className="chips">{MAKES.map((x) => <button key={x} type="button" aria-pressed={f.make === x} onClick={() => setF({ ...f, make: x })}>{x}</button>)}</div></div>{inp("make", "Marcă")}{inp("model", "Model")}{inp("trim", "Versiune", { hint: "Opțional" })}{inp("year", "An fabricație", { numeric: true })}{inp("km", "Kilometri", { numeric: true })}{inp("vin", "Serie VIN", { hint: "Opțional. Crește încrederea cumpărătorilor." })}{pick("body", "Caroserie", BODIES, false, (v) => <BodyShape name={v} />)}{pick("fuel", "Combustibil", FUELS, false, (v) => <FuelIcon name={v} />)}</div>}
      {step === 1 && <div className="form"><div className="full stack" style={{ gap: 10 }}><p className="field">Culoarea</p><div className="swatches">{COLORS.map(([x, c]) => <button key={x} type="button" aria-pressed={f.color === x} onClick={() => setF({ ...f, color: x })}><i style={{ background: c }} aria-hidden="true" />{x}</button>)}</div></div>{inp("color", "Culoare", { hint: "Alege mai sus sau scrie nuanța exactă." })}{inp("hp", "Putere, în CP", { numeric: true })}{inp("city", "Oraș")}{inp("owners", "Număr de proprietari", { numeric: true })}{pick("gearbox", "Cutie de viteze", ["Automată", "Manuală"])}<label className="field full">Descriere<textarea value={f.text} aria-invalid={!!err.text} aria-describedby="text-e" onChange={(e) => setF({ ...f, text: e.target.value })} /><span id="text-e" className={err.text ? "err" : "hint"}>{err.text ?? "Întreținere, dotări, defecte cunoscute."}</span></label></div>}
      {step === 2 && <div className="stack"><FilePick label={`Fotografii (${photos.length} din 8)`} button="Alege fotografii" hint="Sau trage-le aici. Prima devine coperta anunțului." accept="image/*" multiple disabled={busy || photos.length >= 8} onFiles={(x) => void add(x)} />{busy && <p role="status">Se pregătesc fotografiile.</p>}<div className="photos">{photos.map((p, i) => <div key={i}><Photo id={p} alt={`Fotografia ${i + 1}`} /><button type="button" className="icon" aria-label={`Șterge fotografia ${i + 1}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}><Close /></button></div>)}</div></div>}
      {step === 3 && <div className="form">{pick("kind", "Vinzi ca", [["fizic", "Persoană fizică"], ["juridic", "Persoană juridică"]], !!me)}{inp("name", f.kind === "juridic" ? "Denumirea firmei" : "Nume")}{inp("phone", "Telefon", { type: "tel" })}{f.kind === "juridic" && inp("cui", "CUI", { full: true, hint: "Verificăm acum doar cifra de control. Administratorul confirmă firma." })}{pick("type", "Tip de vânzare", [["fix", "Preț fix"], ["licitatie", "Licitație"]])}{inp("price", f.type === "fix" ? "Preț, în euro" : "Preț de pornire, în euro", { numeric: true })}{f.type === "licitatie" && pick("days", "Durată", [["3", "3 zile"], ["7", "7 zile"], ["14", "14 zile"]])}</div>}
      {step === 4 && <div className="stack">{photos[0] && <div className="shot" style={{ maxWidth: 520 }}><Photo id={photos[0]} alt="Coperta anunțului" /></div>}<h3>{[f.make, f.model, f.trim].filter(Boolean).join(" ")}</h3><dl className="specs">{[["An", f.year], ["Kilometri", km(+f.km)], ["Putere", `${f.hp} CP`], ["Combustibil", f.fuel], ["Cutie", f.gearbox], ["Oraș", f.city], [f.type === "fix" ? "Preț" : "Pornire licitație", eur(+f.price)], ["Vânzător", f.name], ["Telefon", f.phone]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl><p>{f.text}</p></div>}
      {msg && <p className="err" role="alert">{msg}</p>}
      <div className="row between"><button type="button" className="btn line" disabled={!step} onClick={() => go(step - 1)}>Înapoi</button><button className="btn" disabled={busy}>{step === 4 ? "Trimite spre aprobare" : "Continuă"}</button></div>
    </form></div>
    <aside className="preview" aria-label="Previzualizarea anunțului"><p className="soft small">Așa se vede anunțul tău</p>
      <div className="shot">{photos[0] ? <Photo id={photos[0]} alt="Coperta anunțului" /> : <div className="ghost"><BodyShape name={f.body} /><span>Aici vine prima fotografie</span></div>}{f.type === "licitatie" && <span className="tag">Licitație, {f.days} zile</span>}</div>
      <h3 className={name ? "" : "soft"}>{name || "Marca și modelul"}</h3><p className="soft num">{facts}</p>
      <p className={`num amount ${f.price ? "" : "soft"}`}>{f.price ? eur(+f.price) : "Prețul tău"}</p>
      <p className="soft small">{f.city || "Orașul"}, {f.kind === "juridic" ? f.name || "firma ta" : "persoană fizică"}</p>
    </aside></div></div>;
}
