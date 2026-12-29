"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Car, Status } from "@/lib/data";
import { clearDraft } from "@/lib/draft";
import { eur, km, plural, validCui } from "@/lib/format";
import { changePassword, endRecovery, explain, type Profile, reload, removeListing, saveProfile, sb, setListing, useLive } from "@/lib/live";
import { LEGAL_DATE } from "@/lib/site";
import { useStore } from "@/lib/store";
import { StatusTag } from "./Account";
import Ask from "./Ask";
import Captcha, { CAPTCHA } from "./Captcha";
import { carName } from "./CarCard";
import { Check } from "./Icons";
import Password from "./Password";
import Photo from "./Photo";

type Mode = "intra" | "nou" | "uitat";
const TITLE: Record<Mode, string> = { intra: "Intră în cont", nou: "Creează cont", uitat: "Resetează parola" };
const INTRO: Record<Mode, string> = { intra: "Vezi anunțurile tale și starea lor.", nou: "Îți trebuie doar ca să vinzi. Anunțurile se pot răsfoi fără cont.", uitat: "Îți trimitem un link cu care alegi o parolă nouă." };
export function Login() {
  const [mode, setMode] = useState<Mode>("intra"), [kind, setKind] = useState("fizic"), [err, setErr] = useState(""), [sent, setSent] = useState(""), [busy, setBusy] = useState(false), [token, setToken] = useState(""), [round, setRound] = useState(0);
  const go = (m: Mode) => { setMode(m); setErr(""); };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? "").trim(), email = s("email"), password = String(f.get("password") ?? "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Scrie o adresă de e-mail validă.");
    if (mode === "nou") {
      if (s("name").length < 2) return setErr("Scrie numele.");
      if (kind === "juridic" && !validCui(s("cui"))) return setErr("CUI-ul nu este valid. Verifică cifrele.");
      if (password.length < 10) return setErr("Parola are nevoie de cel puțin 10 caractere.");
      if (!f.get("terms")) return setErr("Acceptă termenii ca să creezi contul.");
    } else if (mode === "intra" && !password) return setErr("Scrie parola.");
    if (CAPTCHA && !token) return setErr("Așteaptă verificarea anti-robot, apoi apasă din nou.");
    setBusy(true); setErr("");
    const to = `${location.origin}/cont`, auth = sb().auth, captchaToken = token || undefined;
    try {
      const { error } = mode === "intra" ? await auth.signInWithPassword({ email, password, options: { captchaToken } }) : mode === "uitat" ? await auth.resetPasswordForEmail(email, { redirectTo: to, captchaToken })
        : await auth.signUp({ email, password, options: { captchaToken, emailRedirectTo: to, data: { kind, name: s("name"), terms: LEGAL_DATE, ...(kind === "juridic" ? { cui: s("cui") } : {}) } } });
      if (error) setErr(explain(error)); else if (mode !== "intra") setSent(mode === "nou" ? `Dacă adresa ${email} nu are deja cont, ai primit un e-mail. Apasă linkul din el ca să activezi contul.` : `Dacă există un cont pentru ${email}, ai primit un link de resetare.`);
    } catch (x) { setErr(explain(x)); } finally { setBusy(false); setToken(""); setRound((n) => n + 1); }
  };
  if (sent) return <div className="empty"><h1>Verifică e-mailul</h1><p className="lead" role="status">{sent}</p><button className="btn line" onClick={() => { setSent(""); go("intra"); }}>Înapoi la autentificare</button></div>;
  return <div className="duo"><div className="auth stack"><div className="stack" style={{ gap: 8 }}><h1>{TITLE[mode]}</h1><p className="soft">{INTRO[mode]}</p></div>
    <form key={mode} className="stack" onSubmit={submit} noValidate>
      {mode === "nou" && <><fieldset className="field"><legend style={{ marginBottom: 8 }}>Tip de cont</legend><div className="choice">{[["fizic", "Persoană fizică"], ["juridic", "Firmă"]].map(([v, t]) => <label key={v}><input type="radio" name="kind" checked={kind === v} onChange={() => setKind(v)} />{t}</label>)}</div></fieldset>
        <label className="field">{kind === "juridic" ? "Denumirea firmei" : "Nume afișat în anunțuri"}<input name="name" maxLength={80} autoComplete={kind === "juridic" ? "organization" : "name"} /></label>{kind === "juridic" && <label className="field">CUI<input name="cui" maxLength={12} /></label>}</>}
      <label className="field">E-mail<input name="email" type="email" autoComplete="email" /></label>
      {mode !== "uitat" && <Password name="password" label="Parolă" fresh={mode === "nou"} hint={mode === "nou" ? "Cel puțin 10 caractere." : undefined} />}
      {mode === "nou" && <><label className="check"><input type="checkbox" name="terms" /><span>Am cel puțin 18 ani și accept <Link className="link" href="/termeni" target="_blank">termenii</Link>.</span></label><p className="hint soft small">Cum folosim datele găsești în <Link className="link" href="/confidentialitate" target="_blank">politica de confidențialitate</Link>.</p></>}
      <Captcha key={round} onToken={setToken} />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Se trimite" : mode === "uitat" ? "Trimite linkul" : TITLE[mode]}</button>
    </form>
    <div className="row between">{mode === "intra" ? <><button className="link" onClick={() => go("nou")}>Creează cont</button><button className="link" onClick={() => go("uitat")}>Am uitat parola</button></> : <button className="link" onClick={() => go("intra")}>Am deja cont</button>}</div></div>
    <div className="login-pic"><Photo id="1778432999466-1f0a0705d481" alt="" sizes="(max-width:940px) 100vw, 55vw" eager /><div><h2>Un singur cont pentru toate mașinile tale</h2><ul className="ticks"><li>Adaugi anunțuri și vezi starea fiecăruia</li><li>Afli motivul dacă un anunț este respins și îl retrimiți</li><li>Marchezi mașina vândută sau o repui la vânzare</li></ul></div></div></div>;
}
function NewPassword() {
  const [err, setErr] = useState("");
  return <div className="auth stack"><h1>Parolă nouă</h1><form className="stack" noValidate onSubmit={async (e) => { e.preventDefault(); const password = String(new FormData(e.currentTarget).get("password") ?? ""); if (password.length < 10) return setErr("Parola are nevoie de cel puțin 10 caractere."); const { error } = await sb().auth.updateUser({ password }); if (error) setErr(explain(error)); else endRecovery(); }}>
    <Password name="password" label="Parola nouă" fresh hint="Cel puțin 10 caractere." />{err && <p className="err" role="alert">{err}</p>}<button className="btn">Salvează parola</button></form></div>;
}
export function LoadError() { return <div className="empty"><h1>Nu am putut încărca datele</h1><p className="soft">Verifică legătura la internet și încearcă din nou.</p><button className="btn" onClick={() => void reload()}>Încearcă din nou</button></div>; }

const SECTIONS = [["", "Prezentare"], ["anunturi", "Anunțurile mele"], ["profil", "Date de contact"], ["securitate", "Securitate"]] as const;
const FILTERS: [Status | "", string][] = [["", "Toate"], ["activ", "Active"], ["in_asteptare", "În așteptare"], ["respins", "Respinse"], ["vandut", "Vândute"]];
const at = (s: string) => (s ? `/cont?s=${s}` : "/cont");
const day = (t: number | string) => new Date(t).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" });

export default function LiveAccount() {
  const { ready, error, profile, account, recovery, cars, listed, email, since } = useLive(), { favs } = useStore(), sp = useSearchParams();
  const s = SECTIONS.find(([k]) => k === sp.get("s"))?.[0] ?? "", [out, setOut] = useState(false);
  if (!ready) return <div className="wrap page"><p role="status">Se încarcă contul.</p></div>;
  if (recovery) return <div className="wrap page"><NewPassword /></div>;
  if (error) return <div className="wrap page"><LoadError /></div>;
  if (!profile) return <div className="wrap page"><Login /></div>;
  const mine = cars.filter((c) => c.sellerId === profile.id);
  return <div className="wrap page"><div className="acct">
    <nav className="side" aria-label="Contul meu">{SECTIONS.map(([k, t]) => <Link key={k} href={at(k)} aria-current={k === s ? "page" : undefined}>{t}{k === "anunturi" && <span className="soft num">{mine.length}</span>}</Link>)}
      <Link href="/favorite">Favorite<span className="soft num">{favs.length}</span></Link>{listed && <Link href="/admin">Administrare</Link>}<hr /><button onClick={() => setOut(true)}>Ieși din cont</button></nav>
    <div>{account?.suspended && <p className="note bad" role="alert" style={{ marginBottom: 28 }}><strong>Contul este suspendat, iar anunțurile nu apar pe site.</strong> {account.reason}</p>}{sp.get("trimis") && <p className="note ok" role="status" style={{ marginBottom: 28 }}>Anunțul a fost trimis. Apare pe site după aprobare.</p>}
      {s === "" && <Overview profile={profile} email={email} since={since} mine={mine} />}
      {s === "anunturi" && <Listings mine={mine} limit={account?.limit ?? 10} />}
      {s === "profil" && <ProfileForm key={profile.id} profile={profile} email={email} />}
      {s === "securitate" && <Security email={email} listed={listed} />}</div></div>
    <Ask open={out} title="Ieși din cont?" text="Rămâi conectat pe celelalte dispozitive. Ciorna de anunț din acest browser se șterge." yes="Ieși din cont" onYes={() => { void clearDraft(profile.id); void sb().auth.signOut({ scope: "local" }); }} onClose={() => setOut(false)} /></div>;
}

function Overview({ profile, email, since, mine }: { profile: Profile; email: string; since: string; mine: Car[] }) {
  const n = (x: Status) => mine.filter((c) => c.status === x).length, active = mine.filter((c) => c.status === "activ"), rejected = mine.filter((c) => c.status === "respins"), noVin = mine.filter((c) => !c.vin && c.status !== "vandut").length;
  const todo: [boolean, string, string, string, string][] = [
    [!!email, "Confirmă adresa de e-mail", email, "", ""],
    [!!profile.phone, "Adaugă telefonul", "Îl scrii o dată și apare gata completat în formular.", at("profil"), "Adaugă"],
    [mine.length > 0, "Publică primul anunț", "Șase pași, apoi un administrator îl verifică.", "/vinde", "Începe"],
  ];
  return <><div className="head"><div><h1>{profile.name}</h1><p className="lead">{profile.kind === "juridic" ? `Firmă, CUI ${profile.cui ?? "necompletat"}` : "Persoană fizică"}{since && `, cont creat pe ${day(since)}`}</p></div><Link className="btn" href="/vinde">Adaugă anunț</Link></div>
    <dl className="stats num"><div><dt>Active</dt><dd>{n("activ")}</dd></div><div><dt>În așteptare</dt><dd>{n("in_asteptare")}</dd></div><div><dt>Vândute</dt><dd>{n("vandut")}</dd></div><div><dt>Valoarea mașinilor active</dt><dd>{eur(active.reduce((a, c) => a + c.price, 0))}</dd></div></dl>
    {rejected.length > 0 && <p className="note wait" style={{ marginBottom: 32 }}>{rejected.length === 1 ? "Un anunț a fost respins." : `${rejected.length} anunțuri au fost respinse.`} <Link className="link" href={at("anunturi")}>Vezi motivul</Link></p>}
    <div className="split" style={{ gap: "clamp(32px,4vw,72px)" }}><section><h2 style={{ marginBottom: 12 }}>De completat</h2><ul className="todo">{todo.map(([ok, t, x, href, cta]) => <li key={t}><span className={`dot ${ok ? "yes" : ""}`}>{ok && <Check />}</span><div><strong>{t}<span className="sr">{ok ? ", făcut" : ", de făcut"}</span></strong><p className="soft small">{x}</p></div>{!ok && href && <Link className="btn line sm" href={href}>{cta}</Link>}</li>)}</ul>{noVin > 0 && <p className="soft small" style={{ marginTop: 16 }}>{noVin === 1 ? "Un anunț nu are" : `${noVin} anunțuri nu au`} seria VIN. Cumpărătorii o cer de obicei la primul mesaj.</p>}</section>
      <section><h2 style={{ marginBottom: 12 }}>Anunțuri recente</h2>{mine.length ? <>{mine.slice(0, 3).map((c) => <div className="item" key={c.id}><Photo id={c.photos[0]} alt="" sizes="132px" /><div><h3><Link href={`/masini/${c.id}`}>{carName(c)}</Link></h3><p className="num">{eur(c.price)}</p>{c.hidden ? <span className="tag bad">Ascuns</span> : <StatusTag s={c.status} />}</div></div>)}<Link className="link" style={{ display: "inline-block", marginTop: 12 }} href={at("anunturi")}>Toate anunțurile</Link></> : <div className="panel"><h3>Nu ai adăugat încă niciun anunț</h3><p className="soft">Pregătește talonul și câteva fotografii făcute ziua.</p><Link className="btn line" href="/vinde">Adaugă anunț</Link></div>}</section></div>
    <section style={{ paddingTop: 64 }}><h2 style={{ marginBottom: 28 }}>Ce se întâmplă cu un anunț</h2><ul className="trust"><li><h3>În așteptare</h3><p className="soft">Doar tu și administratorul îl vedeți.</p></li><li><h3>Activ</h3><p className="soft">Apare pe site, iar cumpărătorii îți pot afișa telefonul.</p></li><li><h3>Respins</h3><p className="soft">Vezi motivul în cont și îl poți retrimite sau șterge.</p></li></ul></section></>;
}

function Listings({ mine, limit }: { mine: Car[]; limit: number }) {
  const [f, setF] = useState<Status | "">(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(""), [del, setDel] = useState<Car | null>(null);
  const act = async (id: string, p: () => Promise<string>) => { setBusy(id); setMsg(await p()); setBusy(""); };
  const list = mine.filter((c) => !f || c.status === f), used = mine.filter((c) => c.status === "activ" || c.status === "in_asteptare").length;
  const B = ({ c, t, to }: { c: Car; t: string; to: "activ" | "vandut" | "in_asteptare" }) => <button className="btn line sm" disabled={busy === c.id} onClick={() => act(c.id, () => setListing(c.id, to))}>{t}</button>;
  return <><div className="head"><div><h1>Anunțurile mele</h1><p className="lead">Anunțuri active sau în așteptare: <span className="num">{used} din {limit}</span>.</p></div><Link className="btn" href="/vinde">Adaugă anunț</Link></div>
    {msg && <p className="note wait" role="alert" style={{ marginBottom: 20 }}>{msg}</p>}
    {mine.length > 0 && <div className="choice" role="group" aria-label="Filtrează după stare">{FILTERS.map(([k, t]) => <label key={k}><input type="radio" name="stare" checked={f === k} onChange={() => setF(k)} />{t} <span className="num">({k ? mine.filter((c) => c.status === k).length : mine.length})</span></label>)}</div>}
    <div style={{ marginTop: 16 }}>{list.map((c) => <div className="item" key={c.id}><Photo id={c.photos[0]} alt="" sizes="132px" /><div><h2 style={{ fontSize: "1.2rem" }}><Link href={`/masini/${c.id}`}>{carName(c)}</Link></h2><p className="num"><strong>{eur(c.price)}</strong></p><p className="soft small num">{c.year}, {km(c.km)}, {c.city}, {plural(c.photos.length, "fotografie", "fotografii")}{c.vin ? "" : ", fără VIN"}</p><p className="row small soft" style={{ gap: 10 }}>{c.hidden ? <span className="tag bad">Ascuns</span> : <StatusTag s={c.status} />}{c.status === "activ" && !c.hidden ? "Publicat" : "Adăugat"} pe {day(c.createdAt)}</p>{c.status === "respins" && <p className="err">Motiv: {c.rejectReason}</p>}</div>
      <div className="row"><Link className="btn line sm" href={`/masini/${c.id}`} aria-label={`Vezi ${carName(c)}`}>Vezi</Link>{!c.hidden && c.status === "activ" && <B c={c} t="Marchează vândută" to="vandut" />}{!c.hidden && c.status === "vandut" && <B c={c} t="Repune la vânzare" to="activ" />}{!c.hidden && c.status === "respins" && <B c={c} t="Retrimite" to="in_asteptare" />}<button className="btn line sm" disabled={busy === c.id} onClick={() => setDel(c)}>Șterge</button></div></div>)}</div>
    {!list.length && <div className="empty"><h2>{mine.length ? "Niciun anunț în starea aleasă" : "Nu ai adăugat încă niciun anunț"}</h2><p className="soft">{mine.length ? "Alege altă stare ca să vezi restul anunțurilor." : "Completezi datele mașinii, adaugi fotografii și îl trimiți spre aprobare."}</p>{!mine.length && <Link className="btn" href="/vinde">Adaugă primul anunț</Link>}</div>}
    <Ask open={!!del} title="Ștergi anunțul?" text={del ? `${carName(del)} și fotografiile lui se șterg definitiv.` : ""} yes="Șterge definitiv" onYes={() => { const c = del!; void act(c.id, () => removeListing(c)); }} onClose={() => setDel(null)} /></>;
}

function ProfileForm({ profile, email }: { profile: Profile; email: string }) {
  const [name, setName] = useState(profile.name), [phone, setPhone] = useState(profile.phone), [err, setErr] = useState<{ name?: string; phone?: string; all?: string }>({}), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  const firm = profile.kind === "juridic";
  return <><div className="head"><div><h1>Date de contact</h1><p className="lead">Numele apare în anunțuri. Telefonul se vede doar când un vizitator îl cere din pagina mașinii.</p></div></div>
    <form noValidate onSubmit={async (e) => { e.preventDefault(); setOk(false); const p = phone.replace(/[\s.-]/g, ""), x: typeof err = {}; if (name.trim().length < 2) x.name = "Scrie numele."; if (p && !/^(\+40|0040|0)\d{9}$/.test(p)) x.phone = "Scrie un număr românesc, de exemplu 07xx xxx xxx."; setErr(x); if (x.name || x.phone) return; setBusy(true); const bad = await saveProfile({ name: name.trim(), phone: p }); setBusy(false); if (bad) setErr({ all: bad }); else setOk(true); }}>
      <div className="block"><div><h2 style={{ fontSize: "1.35rem" }}>Cum te văd cumpărătorii</h2><p className="soft">Modificările apar la anunțurile trimise de acum înainte. Cele vechi păstrează datele inițiale.</p></div><div className="form">
        <label className="field">{firm ? "Denumirea firmei" : "Nume afișat"}<input value={name} maxLength={80} autoComplete={firm ? "organization" : "name"} aria-invalid={!!err.name} aria-describedby="p-n" onChange={(e) => { setName(e.target.value); setOk(false); }} /><span id="p-n" className="err">{err.name}</span></label>
        <label className="field">Telefon<input type="tel" value={phone} maxLength={20} autoComplete="tel" aria-invalid={!!err.phone} aria-describedby="p-t" onChange={(e) => { setPhone(e.target.value); setOk(false); }} /><span id="p-t" className={err.phone ? "err" : "hint"}>{err.phone ?? "Opțional. Îl poți schimba la fiecare anunț."}</span></label>
        <div className="full row"><button className="btn" disabled={busy}>{busy ? "Se salvează" : "Salvează"}</button><span role="status">{ok && "Datele au fost salvate."}</span>{err.all && <span className="err" role="alert">{err.all}</span>}</div></div></div></form>
    <div className="block"><div><h2 style={{ fontSize: "1.35rem" }}>Datele contului</h2><p className="soft">Nu se pot schimba din site. Pentru corecturi, scrie administratorului.</p></div><dl className="specs"><div><dt>E-mail</dt><dd>{email}</dd></div><div><dt>Tip de cont</dt><dd>{firm ? "Firmă" : "Persoană fizică"}</dd></div>{firm && <div><dt>CUI</dt><dd className="num">{profile.cui ?? "Necompletat"}</dd></div>}</dl></div></>;
}

function Security({ email, listed }: { email: string; listed: boolean }) {
  const [err, setErr] = useState(""), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [all, setAll] = useState(false);
  return <><div className="head"><div><h1>Securitate</h1><p className="lead">Parola și dispozitivele pe care ești conectat.</p></div></div>
    <div className="block"><div><h2 style={{ fontSize: "1.35rem" }}>Schimbă parola</h2><p className="soft">Cel puțin 10 caractere. Folosește una pe care nu o mai ai pe alt site.</p></div>
      <form className="form" noValidate onSubmit={async (e) => { e.preventDefault(); const el = e.currentTarget, f = new FormData(el), a = String(f.get("acum") ?? ""), b = String(f.get("noua") ?? ""), c = String(f.get("iar") ?? ""); setOk(false); if (!a) return setErr("Scrie parola actuală."); if (b.length < 10) return setErr("Parola nouă are nevoie de cel puțin 10 caractere."); if (b !== c) return setErr("Cele două parole noi nu sunt la fel."); setErr(""); setBusy(true); const bad = await changePassword(a, b); setBusy(false); if (bad) setErr(bad); else { setOk(true); el.reset(); } }}>
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
        <Password name="acum" label="Parola actuală" full /><Password name="noua" label="Parola nouă" fresh /><Password name="iar" label="Repetă parola nouă" fresh />
        <div className="full row"><button className="btn" disabled={busy}>{busy ? "Se salvează" : "Schimbă parola"}</button><span role="status">{ok && "Parola a fost schimbată."}</span>{err && <span className="err" role="alert">{err}</span>}</div></form></div>
    <div className="block"><div><h2 style={{ fontSize: "1.35rem" }}>Dispozitive conectate</h2><p className="soft">Dacă ai folosit un calculator care nu este al tău, închide toate sesiunile.</p></div><div><button className="btn line" onClick={() => setAll(true)}>Ieși de pe toate dispozitivele</button></div></div>
    {listed && <div className="block"><div><h2 style={{ fontSize: "1.35rem" }}>Cod din telefon</h2><p className="soft">Obligatoriu pentru contul de administrator. Fără el, baza de date refuză orice aprobare.</p></div><div><Link className="btn line" href="/admin">Deschide administrarea</Link></div></div>}
    <Ask open={all} title="Ieși de pe toate dispozitivele?" text="Va trebui să intri din nou în cont, inclusiv aici." yes="Ieși de peste tot" onYes={() => void sb().auth.signOut({ scope: "global" })} onClose={() => setAll(false)} /></>;
}
