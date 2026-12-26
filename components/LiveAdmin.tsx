"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Car, Status } from "@/lib/data";
import { checks } from "@/lib/checks";
import { eur, km, num, plain, showMonth, vinMake } from "@/lib/format";
import { explain, phoneOf, type Profile, reload, review, sb, useLive } from "@/lib/live";
import { StatusTag } from "./Account";
import { carName } from "./CarCard";
import { LoadError } from "./LiveAccount";
import Photo from "./Photo";
import Tabs from "./Tabs";

/** SVG-ul primit nu are viewBox, deci s-ar tăia la redimensionare. */
const scalable = (qr: string) => { const w = /<svg[^>]*?\swidth="(\d+)"/.exec(qr)?.[1]; return !w || /<svg[^>]*viewBox/.test(qr) ? qr : qr.replace("<svg", `<svg viewBox="0 0 ${w} ${w}" shape-rendering="crispEdges"`); };
// Cheia abia creată rămâne în memorie cât timp navighezi prin site, altfel fiecare revenire ar schimba codul QR.
let pending: { user: string; id: string; qr?: string; secret?: string } | null = null;
/** Al doilea factor: baza de date refuză acțiunile de administrator fără el. */
function SecondFactor({ user }: { user: string }) {
  const [f, setF] = useState<{ id: string; qr?: string; secret?: string } | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), once = useRef(false);
  useEffect(() => {
    if (once.current) return; once.current = true;
    void (async () => {
      try {
        const mfa = sb().auth.mfa, { data, error } = await mfa.listFactors(); if (error) throw error;
        const ok = data.totp[0]; if (ok) return setF({ id: ok.id });
        if (pending?.user === user && data.all.some((x) => x.id === pending!.id)) return setF(pending);
        for (const x of data.all) if (x.status === "unverified") await mfa.unenroll({ factorId: x.id });
        const n = await mfa.enroll({ factorType: "totp" }); if (n.error) throw n.error;
        pending = { user, id: n.data.id, qr: scalable(n.data.totp.qr_code), secret: n.data.totp.secret }; setF(pending);
      } catch { setErr("Verificarea în doi pași nu a putut porni. Reîncarcă pagina."); }
    })();
  }, [user]);
  return <div className="duo"><div className="auth stack"><h1>Cod din telefon</h1>
    {f?.qr && <><p>Scanează codul cu o aplicație de autentificare, de exemplu Google Authenticator sau Parole de la Apple.</p>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.qr} alt="Cod QR pentru aplicația de autentificare" className="qr" /><details><summary>Nu pot scana codul</summary><p style={{ marginTop: 12 }}>În aplicație alege introducerea manuală a unei chei, bazată pe timp, și scrie:</p><p className="key">{f.secret?.match(/.{1,4}/g)?.join(" ")}</p></details></>}
    <form className="stack" noValidate onSubmit={async (e) => { e.preventDefault(); if (!f) return; const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, ""); if (!/^\d{6}$/.test(code)) return setErr("Scrie cele 6 cifre din aplicație."); setBusy(true); setErr(""); try { const { error } = await sb().auth.mfa.challengeAndVerify({ factorId: f.id, code }); if (error) setErr(explain(error)); else await reload(); } catch (x) { setErr(explain(x)); } setBusy(false); }}>
      <label className="field">Codul de 6 cifre<input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} /></label>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={!f || busy}>Continuă</button></form></div>
    <div className="stack" style={{ gap: 28 }}><h2>{f?.qr ? "Cum îl activezi" : "De ce îl cerem"}</h2><ol className="checks" style={{ gridTemplateColumns: "1fr" }}>{(f?.qr ? [["Adaugă contul în aplicație", "Scanează codul din aplicația de autentificare, nu cu camera. Dacă nu merge, scrie cheia de mână."], ["Scrie cele 6 cifre", "Se schimbă la 30 de secunde. Dacă mai au puțin, așteaptă-le pe următoarele."], ["Păstrează aplicația", "Vei avea nevoie de ea la fiecare intrare în administrare. Dacă reîncarci pagina înainte să termini, primești alt cod QR."]] : [["Parola nu ajunge", "Cine îți află parola tot nu poate aproba anunțuri fără telefonul tău."], ["Deschide aplicația", "Folosește cele 6 cifre afișate acum pentru acest site."]]).map(([t, x]) => <li key={t}><h3>{t}</h3><p className="soft">{x}</p></li>)}</ol></div></div>;
}
export default function LiveAdmin() {
  const { ready, error, profile, listed, admin, cars } = useLive(); const [people, setPeople] = useState<Record<string, Profile>>({}), [msg, setMsg] = useState("");
  useEffect(() => { if (admin) void sb().from("profiles").select("id,kind,name,phone,cui").limit(1000).then(({ data }) => setPeople(Object.fromEntries((data ?? []).map((p) => [p.id, p as Profile])))); }, [admin, cars]);
  if (!ready) return <div className="wrap page"><p role="status">Se încarcă.</p></div>;
  if (error) return <div className="wrap page"><LoadError /></div>;
  if (!listed) return <div className="wrap page"><div className="empty"><h1>Administrare</h1><p className="lead">{profile ? "Contul tău nu are acces aici." : "Intră întâi în contul de administrator."}</p><Link className="btn" href="/cont">{profile ? "Contul meu" : "Intră în cont"}</Link></div></div>;
  if (!admin) return <div className="wrap page"><SecondFactor user={profile!.id} /></div>;
  return <Board cars={cars} people={people} msg={msg} fail={setMsg} />;
}
const ALL: [Status | "", string][] = [["", "Toate"], ["activ", "Active"], ["in_asteptare", "În așteptare"], ["respins", "Respinse"], ["vandut", "Vândute"]];
const day = (t: number) => new Date(t).toLocaleDateString("ro-RO", { day: "numeric", month: "short", year: "numeric" });
function Board({ cars, people, msg, fail }: { cars: Car[]; people: Record<string, Profile>; msg: string; fail: (m: string) => void }) {
  const [tab, setTab] = useState("aprobat"), [st, setSt] = useState<Status | "">(""), [q, setQ] = useState("");
  const wait = cars.filter((c) => c.status === "in_asteptare").sort((a, b) => a.createdAt - b.createdAt), who = Object.values(people), n = (s: Status) => cars.filter((c) => c.status === s).length;
  const has = (t: string) => plain(q).split(/\s+/).every((w) => plain(t).includes(w));
  const list = cars.filter((c) => (!st || c.status === st) && has(`${carName(c)} ${c.sellerName} ${c.city} ${c.vin ?? ""}`)), users = who.filter((p) => has(`${p.name} ${p.phone} ${p.cui ?? ""}`));
  const search = (label: string) => <label className="field" style={{ maxWidth: 420, marginBottom: 20 }}>{label}<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>;
  return <div className="wrap page"><div className="head"><div><h1>Administrare</h1><p className="lead">Aprobi anunțurile și vezi cine vinde pe site.</p></div></div>
    <dl className="stats num"><div><dt>De aprobat</dt><dd>{wait.length}</dd></div><div><dt>Active</dt><dd>{n("activ")}</dd></div><div><dt>Vândute</dt><dd>{n("vandut")}</dd></div><div><dt>Conturi</dt><dd>{who.length}</dd></div></dl>
    {msg && <p className="note wait" role="alert" style={{ marginBottom: 24 }}>{msg}</p>}
    <Tabs items={[["aprobat", `De aprobat (${wait.length})`], ["anunturi", `Anunțuri (${cars.length})`], ["conturi", `Conturi (${who.length})`]]} value={tab} set={(t) => { setTab(t); setQ(""); }} />
    {tab === "aprobat" && (wait.length ? wait.map((c) => <Review key={c.id} car={c} who={people[c.sellerId]} twin={c.vin ? cars.find((x) => x.id !== c.id && x.vin === c.vin) : undefined} fail={fail} />) : <div className="empty"><h2>Totul este verificat</h2><p className="soft">Anunțurile noi apar aici, cele mai vechi primele.</p></div>)}
    {tab === "anunturi" && <>{search("Caută după mașină, vânzător, oraș sau VIN")}<div className="choice" role="group" aria-label="Filtrează după stare" style={{ marginBottom: 20 }}>{ALL.map(([k, t]) => <label key={k}><input type="radio" name="st" checked={st === k} onChange={() => setSt(k)} />{t}</label>)}</div>
      <div className="tablewrap" tabIndex={0} role="region" aria-label="Anunțuri"><table className="num"><thead><tr><th>Mașină</th><th>Vânzător</th><th>Oraș</th><th>Preț</th><th>Data</th><th>Stare</th></tr></thead><tbody>{list.map((c) => <tr key={c.id}><td><Link className="link" href={`/masini/${c.id}`}>{carName(c)}</Link></td><td>{c.sellerName}</td><td>{c.city}</td><td>{eur(c.price)}</td><td>{day(c.createdAt)}</td><td><StatusTag s={c.status} /></td></tr>)}</tbody></table></div>{!list.length && <p className="soft" style={{ marginTop: 20 }}>Niciun anunț nu se potrivește.</p>}</>}
    {tab === "conturi" && <>{search("Caută după nume, telefon sau CUI")}<div className="tablewrap" tabIndex={0} role="region" aria-label="Conturi"><table className="num"><thead><tr><th>Nume</th><th>Tip</th><th>CUI</th><th>Telefon</th><th>Anunțuri</th></tr></thead><tbody>{users.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.kind === "juridic" ? "Firmă" : "Persoană fizică"}</td><td>{p.cui ?? ""}</td><td>{p.phone}</td><td>{cars.filter((c) => c.sellerId === p.id).length}</td></tr>)}</tbody></table></div>{!users.length && <p className="soft" style={{ marginTop: 20 }}>Niciun cont nu se potrivește.</p>}</>}
  </div>;
}
function Review({ car, who, twin, fail }: { car: Car; who?: Profile; twin?: Car; fail: (m: string) => void }) {
  const [no, setNo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false), [tel, setTel] = useState("");
  const send = async (ok: boolean) => { setBusy(true); fail(await review(car.id, ok, ok ? undefined : why.trim())); setBusy(false); };
  const firm = car.sellerKind === "juridic", vin = car.vin ? vinMake(car.vin) : undefined;
  const facts: [string, React.ReactNode][] = [["Preț", eur(car.price)], ["An", car.year], ["Rulaj", km(car.km)], ["Putere", `${car.hp} CP`], ["Combustibil", car.fuel], ["Cutie", car.gearbox], ["Cilindree", car.cc ? `${num(car.cc)} cm³` : "Nespecificată"], ["Tracțiune", car.drive ?? "Nespecificată"], ["Normă", car.euro ?? "Nespecificată"], ["Prima înmatriculare", showMonth(car.firstReg) ?? "Nespecificată"], ["Service", car.service ?? "Nespecificat"], ["Daune", car.damage ?? "Nespecificate"], ["ITP până în", showMonth(car.itp) ?? "Nespecificat"], ["Garanție până în", showMonth(car.warranty) ?? "Nespecificată"], ["TVA deductibil", car.vat ? "Da" : "Nu"], ["Caroserie", car.body], ["Culoare", car.color], ["Oraș", car.city], ["Proprietari", car.owners ?? "Nespecificat"], ["VIN", car.vin ?? "Lipsește"], ["Marca din VIN", vin ?? (car.vin ? "Necunoscută" : "Fără VIN")], ["Vânzător", car.sellerName], ["Tip", firm ? `Firmă, CUI ${who?.cui ?? "necompletat"}` : "Persoană fizică"], ["Telefon", tel || <button className="link" style={{ padding: 0 }} onClick={async () => setTel((await phoneOf(car.id)) || "Indisponibil")}>Arată</button>], ["Trimis", day(car.createdAt)]];
  return <article className="rev"><div className="stack"><div className="shot"><Photo id={car.photos[0]} alt={`Coperta pentru ${carName(car)}`} sizes="(max-width:900px) 100vw, 50vw" /></div>{car.photos.length > 1 && <div className="photos">{car.photos.slice(1).map((p, i) => <a key={p} href={p} target="_blank" rel="noreferrer"><Photo id={p} alt={`Fotografia ${i + 2}`} sizes="180px" /></a>)}</div>}</div>
    <div className="stack" style={{ alignContent: "start" }}><h2><Link href={`/masini/${car.id}`}>{carName(car)}</Link></h2>
      {twin && <p className="note wait">Aceeași serie VIN apare și în anunțul <Link className="link" href={`/masini/${twin.id}`}>{carName(twin)}</Link> de la {twin.sellerName}.</p>}
      <dl className="specs num">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{checks(car).filter((c) => c.state === "atentie").map((c) => <p className="note wait" key={c.title}><strong>{c.title}.</strong> {c.text}</p>)}{!!car.equipment?.length && <p><strong>Dotări:</strong> {car.equipment.join(", ")}</p>}<p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{car.text}</p>
      {no ? <form className="stack" onSubmit={(e) => { e.preventDefault(); if (why.trim()) void send(false); }}><label className="field">Motivul respingerii<textarea value={why} autoFocus maxLength={500} onChange={(e) => setWhy(e.target.value)} aria-describedby={`h-${car.id}`} /><span id={`h-${car.id}`} className="hint">Vânzătorul îl vede în cont.</span></label><div className="choice">{REASONS.map((r) => <button type="button" key={r} className="btn line sm" onClick={() => setWhy(r)}>{r}</button>)}</div><div className="row"><button className="btn" disabled={busy || !why.trim()}>Respinge anunțul</button><button type="button" className="btn line" onClick={() => setNo(false)}>Renunță</button></div></form>
        : <div className="row"><button className="btn" disabled={busy} onClick={() => void send(true)}>Aprobă</button><button className="btn line" onClick={() => setNo(true)}>Respinge</button></div>}</div></article>;
}
const REASONS = ["Fotografiile nu arată mașina.", "Descrierea este incompletă.", "Datele nu se potrivesc cu seria VIN."];
