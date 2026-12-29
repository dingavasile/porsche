"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BODIES, type Car, DAMAGE, DRIVES, EUROS, FUELS, SERVICE } from "@/lib/data";
import { clearDraft, loadDraft, saveDraft, savePhotos } from "@/lib/draft";
import { EQUIPMENT } from "@/lib/equipment";
import { cleanVin, eur, km, plural, readMonth, showMonth, validCui, validVin, VAT } from "@/lib/format";
import { LIVE, publish, useLive } from "@/lib/live";
import { actions, useStore } from "@/lib/store";
import Ask from "./Ask";
import { BodyShape, Close, FuelIcon } from "./Icons";
import FilePick from "./FilePick";
import { Login } from "./LiveAccount";
import Photo from "./Photo";
import Timeline from "./Timeline";

const STEPS = ["Mașina", "Detalii", "Stare și dotări", "Fotografii", "Preț și contact", "Verificare"];
const TIPS: [string, string][][] = [
  [["Copiază datele din talon", "Marca, versiunea și anul trebuie să fie exact ca în acte."], ["Scrie rulajul de pe bord", "Cumpărătorul îl compară cu istoricul de la inspecții."], ["Adaugă seria VIN", "Este opțională. Public se văd doar primele 11 caractere."]],
  [["Spune și defectele", "O zgârietură menționată în anunț nu mai e motiv de negociere la vizionare."], ["Menționează întreținerea", "Ultima revizie, distribuția, anvelopele și facturile pe care le ai."], ["Evită majusculele", "Un text scris normal se citește mai ușor."]],
  [["Bifează doar ce are mașina", "O dotare bifată greșit se vede imediat la vizionare."], ["Fii sincer la daune", "Cumpărătorul le poate afla din istoric. O reparație declarată inspiră încredere."], ["Pregătește dovezile", "Facturi de service, talon cu ITP valabil și certificatul de garanție."]],
  [["Fotografiază ziua", "Lumina naturală, fără soare puternic, arată culoarea reală."], ["Arată toată mașina", "Față, spate, ambele laturi, interior, bord cu kilometri și jante."], ["Acoperă datele personale", "Ai grijă să nu apară acte, adrese sau alte persoane."]],
  [["Compară cu piața", "Uită-te la mașini cu an și rulaj apropiate înainte să alegi prețul."], ["Lasă loc de negociere", "Dar pornește de la o sumă pe care o poți justifica."], ["Verifică telefonul", "Aici te sună cumpărătorii."]],
  [["Mai citește o dată", "După trimitere, anunțul nu se poate edita."], ["Urmează aprobarea", "Un administrator verifică anunțul. Dacă îl respinge, vezi motivul în cont."], ["Pregătește actele", "Talon, carte de identitate a mașinii, ITP și facturile de service."]],
];
const blank = { make: "", model: "", trim: "", year: "", km: "", fuel: "Benzină", body: "Coupe", gearbox: "Automată", hp: "", color: "", city: "", vin: "", owners: "1", text: "", kind: "fizic", name: "", cui: "", phone: "", type: "fix", price: "", days: "3", firstReg: "", cc: "", drive: "", euro: "", service: "", damage: "", itp: "", warranty: "", more: "" };
type F = typeof blank;
const MAX = LIVE ? 20 : 8;
const MAKES = ["Porsche", "BMW", "Mercedes-AMG", "Audi", "Ferrari", "Bentley", "Land Rover"];
const COLORS: [string, string][] = [["Negru", "#15181a"], ["Gri", "#73797d"], ["Argintiu", "#c9ced1"], ["Alb", "#ffffff"], ["Albastru", "#23457a"], ["Roșu", "#a3271c"], ["Verde", "#1f4d3a"], ["Bej", "#cdbb9c"]];

/** Micșorează poza în browser. Refacerea ca JPEG scoate și locația GPS din fișier. */
async function shrink(file: File): Promise<string> {
  const b = await createImageBitmap(file); const k = Math.min(1, (LIVE ? 1800 : 1000) / Math.max(b.width, b.height));
  const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL("image/jpeg", LIVE ? 0.8 : 0.72);
}
type Row = { year: string; km: string; text: string };
const ROWS = 20, filled = (r: Row) => !!(r.year || r.km || r.text.trim());
/** Verifică istoricul pe ani. Rândurile goale se ignoră. */
function checkRows(rows: Row[], f: F): Partial<Row>[] {
  const now = new Date().getFullYear();
  return rows.map((r) => {
    const e: Partial<Row> = {}; if (!filled(r)) return e;
    if (!(+r.year >= Math.max(1900, +f.year - 1) && +r.year <= now)) e.year = `Scrie un an între ${Math.max(1900, +f.year - 1)} și ${now}.`;
    if (r.km && +r.km > +f.km) e.km = `Rulajul din anunț este ${km(+f.km)}.`;
    if (r.text.trim().length < 3) e.text = "Scrie ce s-a făcut.";
    return e;
  });
}
const history = (rows: Row[]) => rows.filter(filled).map((r) => ({ year: +r.year, km: r.km ? +r.km : undefined, text: r.text.trim() })).sort((a, b) => a.year - b.year || (a.km ?? Infinity) - (b.km ?? Infinity) || 0);
const others = (f: F) => f.more.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
function check(step: number, f: F): Partial<Record<keyof F, string>> {
  const e: Partial<Record<keyof F, string>> = {}, year = new Date().getFullYear();
  if (step === 0) { if (!f.make.trim()) e.make = "Scrie marca."; if (!f.model.trim()) e.model = "Scrie modelul."; if (!(+f.year >= 1900 && +f.year <= year + 1)) e.year = `Scrie un an între 1900 și ${year + 1}.`; if (f.km === "" || +f.km > 2e6) e.km = "Scrie rulajul în kilometri."; if (f.firstReg && !readMonth(f.firstReg)) e.firstReg = "Scrie luna și anul, de exemplu 03.2021."; if (f.cc && !(+f.cc >= 50 && +f.cc <= 10000)) e.cc = "Scrie cilindreea în cm³, de exemplu 1995."; if (f.vin && !validVin(cleanVin(f.vin))) e.vin = "Seria are 17 litere și cifre, fără I, O sau Q."; }
  if (step === 1) { if (!(+f.hp > 0 && +f.hp < 3000)) e.hp = "Scrie puterea în cai putere."; if (!f.color.trim()) e.color = "Scrie culoarea."; if (!f.city.trim()) e.city = "Scrie orașul."; if (!(+f.owners >= 1 && +f.owners <= 50)) e.owners = "Scrie numărul de proprietari."; if (f.text.trim().length < 30) e.text = "Scrie cel puțin 30 de caractere despre mașină."; }
  if (step === 2) { if (f.itp && !readMonth(f.itp)) e.itp = "Scrie luna și anul, de exemplu 06.2027."; if (f.warranty && !readMonth(f.warranty)) e.warranty = "Scrie luna și anul, de exemplu 06.2027."; if (others(f).some((x) => x.length < 2 || x.length > 60)) e.more = "Fiecare dotare are nevoie de 2 până la 60 de caractere."; else if (others(f).length > 20) e.more = "Scrie cel mult 20 de dotări."; }
  if (step === 4) { if (!(+f.price >= 500)) e.price = "Scrie un preț de cel puțin 500 €."; if (f.name.trim().length < 2) e.name = "Scrie numele."; if (!/^(\+40|0040|0)\d{9}$/.test(f.phone.replace(/[\s.-]/g, ""))) e.phone = "Scrie un număr românesc, de exemplu 07xx xxx xxx."; if (f.kind === "juridic" && !validCui(f.cui)) e.cui = "CUI-ul nu este valid. Verifică cifrele."; }
  return e;
}
export default function Sell() {
  const sp = useSearchParams(); const { role, allCars, deals, me, ready } = useStore(), { profile, email, account } = useLive(), router = useRouter();
  const [step, setStep] = useState(0), [f, setF] = useState<F>({ ...blank, kind: sp.get("tip") === "juridic" ? "juridic" : "fizic" });
  const [err, setErr] = useState<ReturnType<typeof check>>({}), [photos, setPhotos] = useState<string[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const [eq, setEq] = useState<string[]>([]), [vat, setVat] = useState(false), [wa, setWa] = useState(false);
  const [hist, setHist] = useState<Row[]>([]), [histErr, setHistErr] = useState<Partial<Row>[]>([]);
  const title = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (me) setF((x) => ({ ...x, kind: me.kind, name: LIVE ? me.name : x.name || me.name, phone: x.phone || profile?.phone || "" })); }, [role, me?.id]);
  // Ciorna: se citește o dată pentru contul curent, apoi se salvează la fiecare schimbare.
  const user = me?.id ?? (LIVE ? "" : "demo"), [loaded, setLoaded] = useState(""), [kept, setKept] = useState<number | null>(null), [textOk, setTextOk] = useState(true), [photosOk, setPhotosOk] = useState(true), [drop, setDrop] = useState(false), sent = useRef(false), saved = textOk && photosOk;
  useEffect(() => {
    if (!ready || !user) return; let on = true;
    void loadDraft<F>(user).then((d) => {
      if (!on) return;
      if (d) { setF((x) => ({ ...x, ...d.f, ...(me && { kind: me.kind }), ...(LIVE && me && { name: me.name }) })); setEq(d.eq ?? []); setHist(d.hist ?? []); setVat(!!d.vat); setWa(!!d.wa); setPhotos(d.photos.slice(0, MAX)); setStep(Math.max(0, Math.min(d.step || 0, d.photos.length ? 5 : 3))); setKept(d.at); }
      setLoaded(user);
    });
    return () => { on = false; };
  }, [ready, user]);
  const typed = step > 0 || eq.length > 0 || hist.some(filled) || photos.length > 0 || (Object.keys(blank) as (keyof F)[]).some((k) => !["kind", "name", "phone"].includes(k) && f[k] !== blank[k]);
  useEffect(() => { if (loaded && loaded === user && typed && !sent.current) setTextOk(saveDraft(user, { step, f, eq, vat, wa, hist })); }, [loaded, user, typed, step, f, eq, vat, wa, hist]);
  useEffect(() => { if (loaded && loaded === user && !sent.current) void savePhotos(user, photos).then((ok) => setPhotosOk(ok || !photos.length)); }, [loaded, user, photos]);
  // Avertisment doar când chiar s-ar pierde ceva: poze în lucru, trimitere pornită sau ciornă nesalvată.
  const risky = busy || (typed && !saved && !done);
  useEffect(() => { if (!risky) return; const stop = (e: BeforeUnloadEvent) => { e.preventDefault(); }; addEventListener("beforeunload", stop); return () => removeEventListener("beforeunload", stop); }, [risky]);
  const wipe = () => { void clearDraft(user); setF({ ...blank, ...(me && { kind: me.kind, name: me.name }), phone: profile?.phone || "" }); setEq([]); setHist([]); setHistErr([]); setVat(false); setWa(false); setPhotos([]); setErr({}); setMsg(""); setStep(0); setKept(null); };
  const dealerLimit = !LIVE && role === "dealer" && me ? deals[me.id].limit : Infinity;
  const used = allCars.filter((c) => c.sellerId === me?.id && (c.status === "activ" || c.status === "in_asteptare")).length;
  const go = (n: number) => { setStep(n); setMsg(""); setTimeout(() => title.current?.focus(), 0); };
  const next = async (e: React.FormEvent) => {
    e.preventDefault(); const x = check(step, LIVE ? { ...f, kind: "fizic" } : f); setErr(x);
    const y = step === 2 ? checkRows(hist, f) : []; setHistErr(y);
    if (Object.keys(x).length || y.some((r) => Object.keys(r).length)) { setTimeout(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 0); return; }
    if (step === 3 && !photos.length) return setMsg("Adaugă cel puțin o fotografie.");
    if (step < 5) return go(step + 1);
    if (used >= dealerLimit) return setMsg(`Ai atins limita de ${dealerLimit} anunțuri din contract. Cere administratorului o limită mai mare.`);
    const seller = me ?? { id: "p-demo", name: f.name };
    const car: Omit<Car, "id" | "createdAt" | "status"> = { make: f.make.trim(), model: f.model.trim(), trim: f.trim.trim(), year: +f.year, km: +f.km, fuel: f.fuel as Car["fuel"], body: f.body as Car["body"], gearbox: f.gearbox as Car["gearbox"], hp: +f.hp, color: f.color.trim(), city: f.city.trim(), vin: f.vin ? cleanVin(f.vin) : undefined, owners: +f.owners, text: f.text.trim(), price: +f.price, phone: f.phone, photos, sellerId: seller.id, sellerName: f.name.trim(), sellerKind: f.kind as Car["sellerKind"], auction: f.type === "licitatie" ? { start: +f.price, endsInHours: 0 } : undefined,
      firstReg: readMonth(f.firstReg), cc: f.fuel !== "Electric" && f.cc ? +f.cc : undefined, drive: f.drive || undefined, euro: f.fuel !== "Electric" && f.euro ? f.euro : undefined, vat: vat && f.kind === "juridic", service: f.service || undefined, damage: f.damage || undefined, itp: readMonth(f.itp), warranty: readMonth(f.warranty), whatsapp: wa, equipment: [...new Set([...eq, ...others(f)])], history: hist.some(filled) ? history(hist) : undefined };
    if (car.auction) car.auction.endsInHours = +f.days * 24;
    if (LIVE) {
      setBusy(true); setMsg(""); const bad = await publish({ ...car, phone: f.phone.replace(/[\s.-]/g, "") }, photos); setBusy(false);
      if (bad) return setMsg(bad);
      sent.current = true; await clearDraft(user); return router.push("/cont?trimis=1");
    }
    if (!actions.addCars([car])) return setMsg("Browserul nu mai are loc pentru poze. Scoate câteva și încearcă din nou.");
    sent.current = true; await clearDraft(user);
    if (!me) actions.setRole("fizic");
    setDone(true);
  };
  const add = async (files: File[]) => {
    if (!files.length) return; setBusy(true); setMsg("");
    const room = MAX - photos.length, picked = [...files], out: string[] = []; let bad = 0;
    for (const x of picked.slice(0, room)) { try { out.push(await shrink(x)); } catch { bad++; } }
    setPhotos((p) => [...p, ...out]); setBusy(false);
    if (bad) setMsg("Unele fișiere nu sunt imagini pe care browserul le poate citi."); else if (picked.length > room) setMsg(`Poți adăuga maximum ${MAX} fotografii.`);
  };
  const inp = (k: keyof F, label: string, o: { hint?: string; numeric?: boolean; full?: boolean; type?: string } = {}) =>
    <label className={`field ${o.full ? "full" : ""}`}>{label}<input value={f[k]} type={o.type} inputMode={o.numeric ? "numeric" : undefined} aria-invalid={!!err[k]} aria-describedby={`${k}-e`} onChange={(e) => setF({ ...f, [k]: o.numeric ? e.target.value.replace(/\D/g, "") : e.target.value })} /><span id={`${k}-e`} className={err[k] ? "err" : "hint"}>{err[k] ?? o.hint}</span></label>;
  const pick = (k: keyof F, label: string, opts: readonly (string | [string, string])[], lock?: boolean, art?: (v: string) => React.ReactNode) =>
    <fieldset className="field full" disabled={lock}><legend style={{ marginBottom: 8 }}>{label}</legend><div className={`choice ${art ? "art" : ""}`}>{opts.map((o) => { const [v, t] = typeof o === "string" ? [o, o] : o; return <label key={v}><input type="radio" name={k} checked={f[k] === v} onChange={() => setF({ ...f, [k]: v })} />{art?.(v)}{t}</label>; })}</div></fieldset>;
  const box = (label: string, on: boolean, set: (v: boolean) => void) => <label key={label}><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />{label}</label>;
  const opt = (k: keyof F, label: string, opts: readonly string[]) => pick(k, label, [["", "Nu precizez"], ...opts.map((o) => [o, o] as [string, string])]);
  const cell = (i: number, k: keyof Row, label: string, o: { numeric?: boolean; max?: number; hint?: string } = {}) =>
    <label className="field">{label}<input value={hist[i][k]} data-row={k} inputMode={o.numeric ? "numeric" : undefined} maxLength={o.max} placeholder={o.hint} aria-invalid={!!histErr[i]?.[k]} aria-describedby={histErr[i]?.[k] ? `h${i}${k}-e` : undefined} onChange={(e) => { const v = o.numeric ? e.target.value.replace(/\D/g, "") : e.target.value; setHist((p) => p.map((r, j) => (j === i ? { ...r, [k]: v } : r))); }} />{histErr[i]?.[k] && <span id={`h${i}${k}-e`} className="err">{histErr[i][k]}</span>}</label>;
  const addRow = () => { setHist((p) => [...p, { year: "", km: "", text: "" }]); setTimeout(() => [...(form.current?.querySelectorAll<HTMLElement>("[data-row=year]") ?? [])].at(-1)?.focus(), 0); };
  const dropRow = (i: number) => { setHist((p) => p.filter((_, j) => j !== i)); setHistErr((p) => p.filter((_, j) => j !== i)); setTimeout(() => form.current?.querySelector<HTMLElement>("[data-add]")?.focus(), 0); };
  if (LIVE && !ready) return <div className="wrap page"><p role="status">Se încarcă.</p></div>;
  if (user && loaded !== user) return <div className="wrap page"><p role="status">Se încarcă formularul.</p></div>;
  if (LIVE && !me) return <div className="wrap page">{email ? <p role="alert">Contul nu a putut fi încărcat. Reîncarcă pagina.</p> : <><p className="note" style={{ marginBottom: 32 }}>Ca să adaugi un anunț ai nevoie de un cont.</p><Login /></>}</div>;
  // Spunem de la început că anunțul ar fi refuzat, nu după șase pași. Ciorna rămâne păstrată.
  const stop = !LIVE || !account || busy || sent.current ? null : account.suspended ? ["Contul este suspendat", `Nu poți trimite anunțuri până la reactivare. Motivul: ${account.reason}`] : used >= account.limit ? ["Ai atins limita de anunțuri", `Contul tău permite ${plural(account.limit, "anunț activ sau în așteptare", "anunțuri active sau în așteptare")}. Marchează o mașină ca vândută sau cere o limită mai mare.`] : null;
  if (stop) return <div className="wrap page"><div className="empty"><h1>{stop[0]}</h1><p className="lead">{stop[1]}</p><div className="row"><Link className="btn" href="/cont?s=anunturi">Anunțurile mele</Link><Link className="btn line" href="/contact">Scrie administratorului</Link></div></div></div>;
  const sale = <fieldset className="field full"><legend style={{ marginBottom: 8 }}>Opțiuni</legend><div className="choice">{box("Răspund și pe WhatsApp", wa, setWa)}{f.kind === "juridic" && box("TVA deductibil", vat, setVat)}</div>{vat && f.kind === "juridic" && +f.price > 0 && <p className="hint num" style={{ marginTop: 8 }}>Prețul fără TVA apare în anunț: {eur(+f.price / (1 + VAT))}.</p>}</fieldset>;
  if (done) return <div className="wrap page"><div className="empty"><h1>Anunțul a fost trimis</h1><p className="lead">Apare pe site după ce îl aprobă un administrator. În demo, îl poți aproba chiar tu din rolul Administrator.</p><div className="row"><Link className="btn" href="/cont">Vezi contul</Link><button className="btn line" onClick={() => { sent.current = false; wipe(); setDone(false); }}>Adaugă altă mașină</button></div></div></div>;
  const name = [f.make, f.model, f.trim].filter(Boolean).join(" ");
  const facts = [f.year, f.km && km(+f.km), f.hp && `${f.hp} CP`, f.fuel.toLowerCase()].filter(Boolean).join(", ");
  return <div>
    <section className="banner"><Photo id="1760040528216-ed7dc6eeb068" alt="" eager /><div className="wrap"><h1>Vinde mașina</h1><p>Șase pași scurți. Anunțul prinde formă pe măsură ce completezi și apare pe site după aprobare.</p></div></section>
    <div className="wrap page">
    {kept !== null && <div className="note row between" role="status" style={{ marginBottom: 28 }}><span>Ai continuat ciorna din {new Date(kept).toLocaleString("ro-RO", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.</span><button type="button" className="link" style={{ padding: 0 }} onClick={() => setDrop(true)}>Începe de la zero</button></div>}
    <Ask open={drop} title="Ștergi ciorna?" text="Datele și fotografiile completate până acum dispar din acest browser." yes="Șterge ciorna" onYes={wipe} onClose={() => setDrop(false)} />
    <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i <= step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{s}</li>)}</ol>
    <div className="sell"><form ref={form} onSubmit={next} noValidate className="stack" style={{ gap: 28 }}>
      <h2 ref={title} tabIndex={-1} style={{ outline: "none" }}>{STEPS[step]}</h2>
      {step === 0 && <div className="form"><div className="full stack" style={{ gap: 10 }}><p className="field">Alege marca sau scrie-o mai jos</p><div className="chips">{MAKES.map((x) => <button key={x} type="button" aria-pressed={f.make === x} onClick={() => setF({ ...f, make: x })}>{x}</button>)}</div></div>{inp("make", "Marcă")}{inp("model", "Model")}{inp("trim", "Versiune", { hint: "Opțional" })}{inp("year", "An fabricație", { numeric: true })}{inp("km", "Kilometri", { numeric: true })}{inp("vin", "Serie VIN", { hint: "Opțional. Apare public în anunț." })}{inp("firstReg", "Prima înmatriculare", { hint: "Opțional. Luna și anul, de exemplu 03.2021." })}{f.fuel !== "Electric" && inp("cc", "Cilindree, în cm³", { numeric: true, hint: "Opțional. În talon, la rubrica P.1." })}{pick("body", "Caroserie", BODIES, false, (v) => <BodyShape name={v} />)}{pick("fuel", "Combustibil", FUELS, false, (v) => <FuelIcon name={v} />)}{opt("drive", "Tracțiune", DRIVES)}{f.fuel !== "Electric" && opt("euro", "Normă de poluare", EUROS)}</div>}
      {step === 1 && <div className="form"><div className="full stack" style={{ gap: 10 }}><p className="field">Culoarea</p><div className="swatches">{COLORS.map(([x, c]) => <button key={x} type="button" aria-pressed={f.color === x} onClick={() => setF({ ...f, color: x })}><i style={{ background: c }} aria-hidden="true" />{x}</button>)}</div></div>{inp("color", "Culoare", { hint: "Alege mai sus sau scrie nuanța exactă." })}{inp("hp", "Putere, în CP", { numeric: true })}{inp("city", "Oraș")}{inp("owners", "Număr de proprietari", { numeric: true })}{pick("gearbox", "Cutie de viteze", ["Automată", "Manuală"])}<label className="field full">Descriere<textarea value={f.text} aria-invalid={!!err.text} aria-describedby="text-e" onChange={(e) => setF({ ...f, text: e.target.value })} /><span id="text-e" className={err.text ? "err" : "hint"}>{err.text ?? "Întreținere, dotări, defecte cunoscute."}</span></label></div>}
      {step === 2 && <div className="form">{opt("service", "Istoric de service", SERVICE)}{opt("damage", "Daune", DAMAGE)}{inp("itp", "ITP valabil până în", { hint: "Opțional. De exemplu 06.2027." })}{inp("warranty", "Garanție până în", { hint: "Opțional. Lasă gol dacă nu mai are." })}
        <fieldset className="field full hist"><legend>Istoric pe ani</legend><p className="hint">Opțional. Revizii, reparații, schimburi de proprietar. Apare în anunț ca scris de tine, neverificat. Nu scrie nume, adrese sau numere de telefon.</p>
          {hist.map((_, i) => <div className="hrow" role="group" aria-label={`Rândul ${i + 1} din istoric`} key={i}>{cell(i, "year", "An", { numeric: true, max: 4 })}{cell(i, "km", "Kilometri", { numeric: true, max: 7, hint: "Opțional" })}{cell(i, "text", "Ce s-a făcut", { max: 160 })}<button type="button" className="icon" aria-label={`Șterge rândul ${i + 1} din istoric`} onClick={() => dropRow(i)}><Close /></button></div>)}
          <div><button type="button" className="btn line" data-add disabled={hist.length >= ROWS} onClick={addRow}>{hist.length ? "Adaugă încă un rând" : "Adaugă un rând"}</button></div></fieldset>
        {EQUIPMENT.map(([t, list]) => <fieldset key={t} className="field full"><legend style={{ marginBottom: 8 }}>{t}</legend><div className="choice">{list.map((x) => box(x, eq.includes(x), (v) => setEq((p) => (v ? [...p, x] : p.filter((y) => y !== x)))))}</div></fieldset>)}
        {inp("more", "Alte dotări", { full: true, hint: "Opțional. Desparte-le prin virgulă." })}</div>}
      {step === 3 && <div className="stack"><FilePick label={`Fotografii (${photos.length} din ${MAX})`} button="Alege fotografii" hint="Sau trage-le aici. Prima devine coperta anunțului." accept="image/*" multiple disabled={busy || photos.length >= MAX} onFiles={(x) => void add(x)} />{busy && <p role="status">Se pregătesc fotografiile.</p>}<div className="photos">{photos.map((p, i) => <div key={i}><Photo id={p} alt={`Fotografia ${i + 1}`} /><button type="button" className="icon" aria-label={`Șterge fotografia ${i + 1}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}><Close /></button></div>)}</div></div>}
      {step === 4 && LIVE && <div className="form">{inp("price", "Preț, în euro", { numeric: true })}{inp("phone", "Telefon", { type: "tel", hint: "Cumpărătorii îl văd când apasă „Arată telefonul”." })}{sale}</div>}
      {step === 4 && !LIVE && <div className="form">{pick("kind", "Vinzi ca", [["fizic", "Persoană fizică"], ["juridic", "Persoană juridică"]], !!me)}{inp("name", f.kind === "juridic" ? "Denumirea firmei" : "Nume")}{inp("phone", "Telefon", { type: "tel" })}{f.kind === "juridic" && inp("cui", "CUI", { full: true, hint: "Verificăm acum doar cifra de control. Administratorul confirmă firma." })}{pick("type", "Tip de vânzare", [["fix", "Preț fix"], ["licitatie", "Licitație"]])}{inp("price", f.type === "fix" ? "Preț, în euro" : "Preț de pornire, în euro", { numeric: true })}{f.type === "licitatie" && pick("days", "Durată", [["3", "3 zile"], ["7", "7 zile"], ["14", "14 zile"]])}{sale}</div>}
      {step === 5 && <div className="stack">{photos[0] && <div className="shot" style={{ maxWidth: 520 }}><Photo id={photos[0]} alt="Coperta anunțului" /></div>}<h3>{[f.make, f.model, f.trim].filter(Boolean).join(" ")}</h3><dl className="specs">{[["An", f.year], ["Kilometri", km(+f.km)], ["Putere", `${f.hp} CP`], ["Combustibil", f.fuel], ["Cutie", f.gearbox], ["Tracțiune", f.drive], ["Normă de poluare", f.fuel === "Electric" ? "" : f.euro], ["Prima înmatriculare", showMonth(readMonth(f.firstReg))], ["Istoric de service", f.service], ["Daune", f.damage], ["ITP până în", showMonth(readMonth(f.itp))], ["Garanție până în", showMonth(readMonth(f.warranty))], ["Dotări", String(eq.length + others(f).length)], ["Fotografii", String(photos.length)], ["Oraș", f.city], [f.type === "fix" ? "Preț" : "Pornire licitație", eur(+f.price)], ["Vânzător", f.name], ["Telefon", f.phone + (wa ? ", și pe WhatsApp" : "")]].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>{hist.some(filled) && <div><h3>Istoric pe ani</h3><Timeline items={history(hist)} /></div>}<p>{f.text}</p></div>}
      {msg && <p className="err" role="alert">{msg}</p>}
      <div className="row between"><button type="button" className="btn line" disabled={!step} onClick={() => go(step - 1)}>Înapoi</button><button className="btn" disabled={busy}>{busy && step === 5 ? "Se trimite" : step === 5 ? "Trimite spre aprobare" : "Continuă"}</button></div>
      {typed && <p className={saved ? "hint" : "err"}>{saved ? "Ciorna se salvează singură în acest browser, timp de 30 de zile." : "Ciorna nu poate fi salvată în acest browser. Nu închide pagina înainte să trimiți anunțul."}</p>}
    </form>
    <aside className="stack" style={{ gap: 28 }}><section className="preview" aria-label="Previzualizarea anunțului"><p className="soft small">Așa se vede anunțul tău</p>
      <div className="shot">{photos[0] ? <Photo id={photos[0]} alt="Coperta anunțului" /> : <div className="ghost"><span>Aici vine prima fotografie</span></div>}{f.type === "licitatie" && <span className="tag">Licitație, {f.days} zile</span>}</div>
      <h3 className={name ? "" : "soft"}>{name || "Marca și modelul"}</h3><p className="soft num">{facts}</p>
      <p className={`num amount ${f.price ? "" : "soft"}`}>{f.price ? eur(+f.price) : "Prețul tău"}</p>
      <p className="soft small">{f.city || "Orașul"}, {f.kind === "juridic" ? f.name || "firma ta" : "persoană fizică"}</p></section>
      <section><h3 style={{ marginBottom: 12 }}>Sfaturi pentru pasul acesta</h3><ul className="tips">{TIPS[step].map(([t, x]) => <li key={t}><strong>{t}</strong><p className="soft">{x}</p></li>)}</ul></section></aside></div></div></div>;
}
