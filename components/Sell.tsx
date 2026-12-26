"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BODIES, type Car, FUELS } from "@/lib/data";
import { cleanVin, eur, km, validCui, validVin } from "@/lib/format";
import { LIVE, publish, useLive } from "@/lib/live";
import { actions, useStore } from "@/lib/store";
import { Close } from "./Icons";
import FilePick from "./FilePick";
import { Login } from "./LiveAccount";
import Photo from "./Photo";

const STEPS = ["Mașina", "Detalii", "Fotografii", "Preț și contact", "Verificare"];
const TIPS: [string, string][][] = [
  [["Copiază datele din talon", "Marca, versiunea și anul trebuie să fie exact ca în acte."], ["Scrie rulajul de pe bord", "Cumpărătorul îl compară cu istoricul de la inspecții."], ["Adaugă seria VIN", "Este opțională, dar scurtează discuțiile de la început."]],
  [["Spune și defectele", "O zgârietură menționată în anunț nu mai e motiv de negociere la vizionare."], ["Menționează întreținerea", "Ultima revizie, distribuția, anvelopele și facturile pe care le ai."], ["Evită majusculele", "Un text scris normal se citește mai ușor."]],
  [["Fotografiază ziua", "Lumina naturală, fără soare puternic, arată culoarea reală."], ["Arată toată mașina", "Față, spate, ambele laturi, interior, bord cu kilometri și jante."], ["Acoperă datele personale", "Ai grijă să nu apară acte, adrese sau alte persoane."]],
  [["Compară cu piața", "Uită-te la mașini cu an și rulaj apropiate înainte să alegi prețul."], ["Lasă loc de negociere", "Dar pornește de la o sumă pe care o poți justifica."], ["Verifică telefonul", "Aici te sună cumpărătorii."]],
  [["Mai citește o dată", "După trimitere, anunțul nu se poate edita."], ["Urmează aprobarea", "Un administrator verifică anunțul. Dacă îl respinge, vezi motivul în cont."], ["Pregătește actele", "Talon, carte de identitate a mașinii, ITP și facturile de service."]],
];
const blank = { make: "", model: "", trim: "", year: "", km: "", fuel: "Benzină", body: "Coupe", gearbox: "Automată", hp: "", color: "", city: "", vin: "", owners: "1", text: "", kind: "fizic", name: "", cui: "", phone: "", type: "fix", price: "", days: "3" };
type F = typeof blank;

/** Micșorează poza în browser. Refacerea ca JPEG scoate și locația GPS din fișier. */
async function shrink(file: File): Promise<string> {
  const b = await createImageBitmap(file); const k = Math.min(1, (LIVE ? 1800 : 1000) / Math.max(b.width, b.height));
  const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL("image/jpeg", LIVE ? 0.8 : 0.72);
}
function check(step: number, f: F): Partial<Record<keyof F, string>> {
  const e: Partial<Record<keyof F, string>> = {}, year = new Date().getFullYear();
  if (step === 0) { if (!f.make.trim()) e.make = "Scrie marca."; if (!f.model.trim()) e.model = "Scrie modelul."; if (!(+f.year >= 1900 && +f.year <= year + 1)) e.year = `Scrie un an între 1900 și ${year + 1}.`; if (f.km === "" || +f.km > 2e6) e.km = "Scrie rulajul în kilometri."; if (f.vin && !validVin(cleanVin(f.vin))) e.vin = "Seria are 17 litere și cifre, fără I, O sau Q."; }
  if (step === 1) { if (!(+f.hp > 0 && +f.hp < 3000)) e.hp = "Scrie puterea în cai putere."; if (!f.color.trim()) e.color = "Scrie culoarea."; if (!f.city.trim()) e.city = "Scrie orașul."; if (!(+f.owners >= 1 && +f.owners <= 50)) e.owners = "Scrie numărul de proprietari."; if (f.text.trim().length < 30) e.text = "Scrie cel puțin 30 de caractere despre mașină."; }
  if (step === 3) { if (!(+f.price >= 500)) e.price = "Scrie un preț de cel puțin 500 €."; if (f.name.trim().length < 2) e.name = "Scrie numele."; if (!/^(\+40|0040|0)\d{9}$/.test(f.phone.replace(/[\s.-]/g, ""))) e.phone = "Scrie un număr românesc, de exemplu 07xx xxx xxx."; if (f.kind === "juridic" && !validCui(f.cui)) e.cui = "CUI-ul nu este valid. Verifică cifrele."; }
  return e;
}
export default function Sell() {
  const sp = useSearchParams(); const { role, allCars, deals, me, ready } = useStore(), { profile, email } = useLive(), router = useRouter();
  const [step, setStep] = useState(0), [f, setF] = useState<F>({ ...blank, kind: sp.get("tip") === "juridic" ? "juridic" : "fizic" });
  const [err, setErr] = useState<ReturnType<typeof check>>({}), [photos, setPhotos] = useState<string[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (me) setF((x) => ({ ...x, kind: me.kind, name: LIVE ? me.name : x.name || me.name, phone: x.phone || profile?.phone || "" })); }, [role, me?.id]);
  const dealerLimit = !LIVE && role === "dealer" && me ? deals[me.id].limit : Infinity;
  const used = allCars.filter((c) => c.sellerId === me?.id && (c.status === "activ" || c.status === "in_asteptare")).length;
  const go = (n: number) => { setStep(n); setMsg(""); setTimeout(() => title.current?.focus(), 0); };
  const next = async (e: React.FormEvent) => {
    e.preventDefault(); const x = check(step, LIVE ? { ...f, kind: "fizic" } : f); setErr(x);
    if (Object.keys(x).length) { setTimeout(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 0); return; }
    if (step === 2 && !photos.length) return setMsg("Adaugă cel puțin o fotografie.");
    if (step < 4) return go(step + 1);
    if (used >= dealerLimit) return setMsg(`Ai atins limita de ${dealerLimit} anunțuri din contract. Cere administratorului o limită mai mare.`);
    const seller = me ?? { id: "p-demo", name: f.name };
    const car: Omit<Car, "id" | "createdAt" | "status"> = { make: f.make.trim(), model: f.model.trim(), trim: f.trim.trim(), year: +f.year, km: +f.km, fuel: f.fuel as Car["fuel"], body: f.body as Car["body"], gearbox: f.gearbox as Car["gearbox"], hp: +f.hp, color: f.color.trim(), city: f.city.trim(), vin: f.vin ? cleanVin(f.vin) : undefined, owners: +f.owners, text: f.text.trim(), price: +f.price, phone: f.phone, photos, sellerId: seller.id, sellerName: f.name.trim(), sellerKind: f.kind as Car["sellerKind"], auction: f.type === "licitatie" ? { start: +f.price, endsInHours: 0 } : undefined };
    if (car.auction) car.auction.endsInHours = +f.days * 24;
    if (LIVE) {
      setBusy(true); setMsg(""); const bad = await publish({ ...car, phone: f.phone.replace(/[\s.-]/g, "") }, photos); setBusy(false);
      return bad ? setMsg(bad) : router.push("/cont?trimis=1");
    }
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
  const pick = (k: keyof F, label: string, opts: readonly (string | [string, string])[], lock?: boolean) =>
    <fieldset className="field full" disabled={lock}><legend style={{ marginBottom: 8 }}>{label}</legend><div className="choice">{opts.map((o) => { const [v, t] = typeof o === "string" ? [o, o] : o; return <label key={v}><input type="radio" name={k} checked={f[k] === v} onChange={() => setF({ ...f, [k]: v })} />{t}</label>; })}</div></fieldset>;
  if (LIVE && !ready) return <div className="wrap page"><p role="status">Se încarcă.</p></div>;
  if (LIVE && !me) return <div className="wrap page">{email ? <p role="alert">Contul nu a putut fi încărcat. Reîncarcă pagina.</p> : <><p className="note" style={{ marginBottom: 32 }}>Ca să adaugi un anunț ai nevoie de un cont.</p><Login /></>}</div>;
  if (done) return <div className="wrap page"><div className="empty"><h1>Anunțul a fost trimis</h1><p className="lead">Apare pe site după ce îl aprobă un administrator. În demo, îl poți aproba chiar tu din rolul Administrator.</p><div className="row"><Link className="btn" href="/cont">Vezi contul</Link><button className="btn line" onClick={() => { setF(blank); setPhotos([]); setStep(0); setDone(false); }}>Adaugă altă mașină</button></div></div></div>;
  return <div className="wrap page">
    <div className="head"><div><h1>Vinde mașina</h1><p className="lead">Cinci pași scurți. Anunțul apare pe site după ce îl aprobă un administrator.</p></div></div>
    <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i <= step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{s}</li>)}</ol>
    <div className="sell"><form ref={form} onSubmit={next} noValidate className="stack" style={{ gap: 28 }}>
      <h2 ref={title} tabIndex={-1} style={{ outline: "none" }}>{STEPS[step]}</h2>
      {step === 0 && <div className="form">{inp("make", "Marcă")}{inp("model", "Model")}{inp("trim", "Versiune", { hint: "Opțional" })}{inp("year", "An fabricație", { numeric: true })}{inp("km", "Kilometri", { numeric: true })}{inp("vin", "Serie VIN", { hint: "Opțional. Apare public în anunț." })}{pick("fuel", "Combustibil", FUELS)}{pick("body", "Caroserie", BODIES)}</div>}
      {step === 1 && <div className="form">{inp("hp", "Putere, în CP", { numeric: true })}{inp("color", "Culoare")}{inp("city", "Oraș")}{inp("owners", "Număr de proprietari", { numeric: true })}{pick("gearbox", "Cutie de viteze", ["Automată", "Manuală"])}<label className="field full">Descriere<textarea value={f.text} aria-invalid={!!err.text} aria-describedby="text-e" onChange={(e) => setF({ ...f, text: e.target.value })} /><span id="text-e" className={err.text ? "err" : "hint"}>{err.text ?? "Întreținere, dotări, defecte cunoscute."}</span></label></div>}
      {step === 2 && <div className="stack"><FilePick label={`Fotografii (${photos.length} din 8)`} button="Alege fotografii" hint="Sau trage-le aici. Prima devine coperta anunțului." accept="image/*" multiple disabled={busy || photos.length >= 8} onFiles={(x) => void add(x)} />{busy && <p role="status">Se pregătesc fotografiile.</p>}<div className="photos">{photos.map((p, i) => <div key={i}><Photo id={p} alt={`Fotografia ${i + 1}`} /><button type="button" className="icon" aria-label={`Șterge fotografia ${i + 1}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}><Close /></button></div>)}</div></div>}
      {step === 3 && LIVE && <div className="form">{inp("price", "Preț, în euro", { numeric: true })}{inp("phone", "Telefon", { type: "tel", hint: "Cumpărătorii îl văd când apasă „Arată telefonul”." })}</div>}
      {step === 3 && !LIVE && <div className="form">{pick("kind", "Vinzi ca", [["fizic", "Persoană fizică"], ["juridic", "Persoană juridică"]], !!me)}{inp("name", f.kind === "juridic" ? "Denumirea firmei" : "Nume")}{inp("phone", "Telefon", { type: "tel" })}{f.kind === "juridic" && inp("cui", "CUI", { full: true, hint: "Verificăm acum doar cifra de control. Administratorul confirmă firma." })}{pick("type", "Tip de vânzare", [["fix", "Preț fix"], ["licitatie", "Licitație"]])}{inp("price", f.type === "fix" ? "Preț, în euro" : "Preț de pornire, în euro", { numeric: true })}{f.type === "licitatie" && pick("days", "Durată", [["3", "3 zile"], ["7", "7 zile"], ["14", "14 zile"]])}</div>}
      {step === 4 && <div className="stack">{photos[0] && <div className="shot" style={{ maxWidth: 520 }}><Photo id={photos[0]} alt="Coperta anunțului" /></div>}<h3>{[f.make, f.model, f.trim].filter(Boolean).join(" ")}</h3><dl className="specs">{[["An", f.year], ["Kilometri", km(+f.km)], ["Putere", `${f.hp} CP`], ["Combustibil", f.fuel], ["Cutie", f.gearbox], ["Oraș", f.city], [f.type === "fix" ? "Preț" : "Pornire licitație", eur(+f.price)], ["Vânzător", f.name], ["Telefon", f.phone]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl><p>{f.text}</p></div>}
      {msg && <p className="err" role="alert">{msg}</p>}
      <div className="row between"><button type="button" className="btn line" disabled={!step} onClick={() => go(step - 1)}>Înapoi</button><button className="btn" disabled={busy}>{busy && step === 4 ? "Se trimite" : step === 4 ? "Trimite spre aprobare" : "Continuă"}</button></div>
    </form>
    <aside className="stack" style={{ gap: 28 }}><section className="preview" aria-label="Previzualizare"><div className="shot"><Photo id={photos[0]} alt="Coperta anunțului" /></div><div className="stack" style={{ gap: 6 }}><h3>{[f.make, f.model, f.trim].filter(Boolean).join(" ") || "Marca și modelul"}</h3><p className="soft num">{[f.year, f.km && km(+f.km), f.hp && `${f.hp} CP`, f.make && f.fuel.toLowerCase()].filter(Boolean).join(", ")}</p><p className="num" style={{ fontWeight: 560, fontSize: "1.12rem" }}>{f.price ? eur(+f.price) : "Prețul tău"}</p><p className="soft small">{f.city || "Orașul"}</p></div></section>
      <section><h3 style={{ marginBottom: 12 }}>Sfaturi pentru pasul acesta</h3><ul className="tips">{TIPS[step].map(([t, x]) => <li key={t}><strong>{t}</strong><p className="soft">{x}</p></li>)}</ul></section></aside></div></div>;
}
