"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Car } from "@/lib/data";
import { eur, validCui } from "@/lib/format";
import { endRecovery, explain, reload, removeListing, sb, setListing, useLive } from "@/lib/live";
import { StatusTag } from "./Account";
import Ask from "./Ask";
import { carName } from "./CarCard";
import Photo from "./Photo";

type Mode = "intra" | "nou" | "uitat";
const TITLE: Record<Mode, string> = { intra: "Intră în cont", nou: "Creează cont", uitat: "Resetează parola" };
export function Login() {
  const [mode, setMode] = useState<Mode>("intra"), [kind, setKind] = useState("fizic"), [err, setErr] = useState(""), [sent, setSent] = useState(""), [busy, setBusy] = useState(false);
  const go = (m: Mode) => { setMode(m); setErr(""); };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? "").trim(), email = s("email"), password = String(f.get("password") ?? "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Scrie o adresă de e-mail validă.");
    if (mode === "nou") {
      if (s("name").length < 2) return setErr("Scrie numele.");
      if (kind === "juridic" && !validCui(s("cui"))) return setErr("CUI-ul nu este valid. Verifică cifrele.");
      if (password.length < 10) return setErr("Parola are nevoie de cel puțin 10 caractere.");
    } else if (mode === "intra" && !password) return setErr("Scrie parola.");
    setBusy(true); setErr("");
    const to = `${location.origin}/cont`, auth = sb().auth;
    try {
      const { error } = mode === "intra" ? await auth.signInWithPassword({ email, password }) : mode === "uitat" ? await auth.resetPasswordForEmail(email, { redirectTo: to })
        : await auth.signUp({ email, password, options: { emailRedirectTo: to, data: { kind, name: s("name"), ...(kind === "juridic" ? { cui: s("cui") } : {}) } } });
      if (error) setErr(explain(error)); else if (mode !== "intra") setSent(mode === "nou" ? `Dacă adresa ${email} nu are deja cont, ai primit un e-mail. Apasă linkul din el ca să activezi contul.` : `Dacă există un cont pentru ${email}, ai primit un link de resetare.`);
    } catch (x) { setErr(explain(x)); } finally { setBusy(false); }
  };
  if (sent) return <div className="empty"><h1>Verifică e-mailul</h1><p className="lead" role="status">{sent}</p><button className="btn line" onClick={() => { setSent(""); go("intra"); }}>Înapoi la autentificare</button></div>;
  return <div className="auth stack"><h1>{TITLE[mode]}</h1>
    <form key={mode} className="stack" onSubmit={submit} noValidate>
      {mode === "nou" && <><fieldset className="field"><legend style={{ marginBottom: 8 }}>Tip de cont</legend><div className="choice">{[["fizic", "Persoană fizică"], ["juridic", "Firmă"]].map(([v, t]) => <label key={v}><input type="radio" name="kind" checked={kind === v} onChange={() => setKind(v)} />{t}</label>)}</div></fieldset>
        <label className="field">{kind === "juridic" ? "Denumirea firmei" : "Nume afișat în anunțuri"}<input name="name" maxLength={80} autoComplete={kind === "juridic" ? "organization" : "name"} /></label>{kind === "juridic" && <label className="field">CUI<input name="cui" maxLength={12} /></label>}</>}
      <label className="field">E-mail<input name="email" type="email" autoComplete="email" /></label>
      {mode !== "uitat" && <label className="field">Parolă<input name="password" type="password" autoComplete={mode === "nou" ? "new-password" : "current-password"} aria-describedby={mode === "nou" ? "par" : undefined} />{mode === "nou" && <span id="par" className="hint">Cel puțin 10 caractere.</span>}</label>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Se trimite" : mode === "uitat" ? "Trimite linkul" : TITLE[mode]}</button>
    </form>
    <div className="row between">{mode === "intra" ? <><button className="link" onClick={() => go("nou")}>Creează cont</button><button className="link" onClick={() => go("uitat")}>Am uitat parola</button></> : <button className="link" onClick={() => go("intra")}>Am deja cont</button>}</div></div>;
}
function NewPassword() {
  const [err, setErr] = useState("");
  return <div className="auth stack"><h1>Parolă nouă</h1><form className="stack" noValidate onSubmit={async (e) => { e.preventDefault(); const password = String(new FormData(e.currentTarget).get("password") ?? ""); if (password.length < 10) return setErr("Parola are nevoie de cel puțin 10 caractere."); const { error } = await sb().auth.updateUser({ password }); if (error) setErr(explain(error)); else endRecovery(); }}>
    <label className="field">Parola nouă<input name="password" type="password" autoComplete="new-password" /></label>{err && <p className="err" role="alert">{err}</p>}<button className="btn">Salvează parola</button></form></div>;
}
export function LoadError() { return <div className="empty"><h1>Nu am putut încărca datele</h1><p className="soft">Verifică legătura la internet și încearcă din nou.</p><button className="btn" onClick={() => void reload()}>Încearcă din nou</button></div>; }

export default function LiveAccount() {
  const { ready, error, profile, recovery, cars, listed, email } = useLive(), sp = useSearchParams();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(""), [del, setDel] = useState<Car | null>(null);
  const act = async (id: string, p: () => Promise<string>) => { setBusy(id); setMsg(await p()); setBusy(""); };
  if (!ready) return <div className="wrap page"><p role="status">Se încarcă contul.</p></div>;
  if (recovery) return <div className="wrap page"><NewPassword /></div>;
  if (error) return <div className="wrap page"><LoadError /></div>;
  if (!profile) return <div className="wrap page"><Login /></div>;
  const mine = cars.filter((c) => c.sellerId === profile.id);
  return <div className="wrap page"><div className="head"><div><h1>{profile.name}</h1><p className="soft">{profile.kind === "juridic" ? `Firmă, CUI ${profile.cui ?? "necompletat"}` : "Persoană fizică"}, {email}</p></div>
    <div className="row"><Link className="btn" href="/vinde">Adaugă anunț</Link>{listed && <Link className="btn line" href="/admin">Administrare</Link>}<button className="btn line" onClick={() => void sb().auth.signOut({ scope: "local" })}>Ieși din cont</button></div></div>
    {sp.get("trimis") && <p className="note ok" role="status">Anunțul a fost trimis. Apare pe site după aprobare.</p>}{msg && <p className="note wait" role="alert">{msg}</p>}
    <h2 style={{ marginTop: 28 }}>Anunțurile mele</h2>
    {mine.length ? mine.map((c) => <div className="item" key={c.id}><Photo id={c.photos[0]} alt="" sizes="132px" /><div><h3><Link href={`/masini/${c.id}`}>{carName(c)}</Link></h3><p className="num">{eur(c.price)}</p><StatusTag s={c.status} />{c.status === "respins" && <p className="err">Motiv: {c.rejectReason}</p>}</div>
      <div className="row">{c.status === "activ" && <button className="btn line sm" disabled={busy === c.id} onClick={() => act(c.id, () => setListing(c.id, "vandut"))}>Marchează vândută</button>}{c.status === "vandut" && <button className="btn line sm" disabled={busy === c.id} onClick={() => act(c.id, () => setListing(c.id, "activ"))}>Repune la vânzare</button>}{c.status === "respins" && <button className="btn line sm" disabled={busy === c.id} onClick={() => act(c.id, () => setListing(c.id, "in_asteptare"))}>Retrimite</button>}<button className="btn line sm" disabled={busy === c.id} onClick={() => setDel(c)}>Șterge</button></div></div>) : <p className="soft" style={{ marginTop: 16 }}>Nu ai adăugat încă niciun anunț.</p>}
    <Ask open={!!del} title="Ștergi anunțul?" text={del ? `${carName(del)} și fotografiile lui se șterg definitiv.` : ""} yes="Șterge definitiv" onYes={() => { const c = del!; void act(c.id, () => removeListing(c)); }} onClose={() => setDel(null)} />
  </div>;
}
