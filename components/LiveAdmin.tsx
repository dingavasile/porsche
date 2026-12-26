"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Car } from "@/lib/data";
import { eur, km, plural } from "@/lib/format";
import { explain, type Profile, reload, review, sb, useLive } from "@/lib/live";
import { StatusTag } from "./Account";
import { carName } from "./CarCard";
import { LoadError } from "./LiveAccount";
import Photo from "./Photo";

/** SVG-ul primit nu are viewBox, deci s-ar tăia la redimensionare. */
const scalable = (qr: string) => { const w = /<svg[^>]*?\swidth="(\d+)"/.exec(qr)?.[1]; return !w || /<svg[^>]*viewBox/.test(qr) ? qr : qr.replace("<svg", `<svg viewBox="0 0 ${w} ${w}" shape-rendering="crispEdges"`); };
/** Al doilea factor: baza de date refuză acțiunile de administrator fără el. */
function SecondFactor() {
  const [f, setF] = useState<{ id: string; qr?: string; secret?: string } | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), once = useRef(false);
  useEffect(() => {
    if (once.current) return; once.current = true;
    void (async () => {
      try {
        const mfa = sb().auth.mfa, { data, error } = await mfa.listFactors(); if (error) throw error;
        const ok = data.totp[0]; if (ok) return setF({ id: ok.id });
        for (const x of data.all) if (x.status === "unverified") await mfa.unenroll({ factorId: x.id });
        const n = await mfa.enroll({ factorType: "totp" }); if (n.error) throw n.error;
        setF({ id: n.data.id, qr: scalable(n.data.totp.qr_code), secret: n.data.totp.secret });
      } catch { setErr("Verificarea în doi pași nu a putut porni. Reîncarcă pagina."); }
    })();
  }, []);
  return <div className="auth stack"><h1>Cod din telefon</h1>
    {f?.qr && <><p>Scanează codul cu o aplicație de autentificare, de exemplu Google Authenticator sau Parole de la Apple.</p>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.qr} alt="Cod QR pentru aplicația de autentificare" className="qr" /><details><summary>Nu pot scana codul</summary><p style={{ marginTop: 12 }}>În aplicație alege introducerea manuală a unei chei, bazată pe timp, și scrie:</p><p className="key">{f.secret?.match(/.{1,4}/g)?.join(" ")}</p></details></>}
    <form className="stack" noValidate onSubmit={async (e) => { e.preventDefault(); if (!f) return; const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, ""); if (!/^\d{6}$/.test(code)) return setErr("Scrie cele 6 cifre din aplicație."); setBusy(true); setErr(""); try { const { error } = await sb().auth.mfa.challengeAndVerify({ factorId: f.id, code }); if (error) setErr(explain(error)); else await reload(); } catch (x) { setErr(explain(x)); } setBusy(false); }}>
      <label className="field">Codul de 6 cifre<input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} /></label>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={!f || busy}>Continuă</button></form></div>;
}
export default function LiveAdmin() {
  const { ready, error, profile, listed, admin, cars } = useLive(); const [people, setPeople] = useState<Record<string, Profile>>({}), [msg, setMsg] = useState("");
  useEffect(() => { if (admin) void sb().from("profiles").select("id,kind,name,phone,cui").limit(1000).then(({ data }) => setPeople(Object.fromEntries((data ?? []).map((p) => [p.id, p as Profile])))); }, [admin, cars]);
  if (!ready) return <div className="wrap page"><p role="status">Se încarcă.</p></div>;
  if (error) return <div className="wrap page"><LoadError /></div>;
  if (!listed) return <div className="wrap page"><div className="empty"><h1>Administrare</h1><p className="lead">{profile ? "Contul tău nu are acces aici." : "Intră întâi în contul de administrator."}</p><Link className="btn" href="/cont">{profile ? "Contul meu" : "Intră în cont"}</Link></div></div>;
  if (!admin) return <div className="wrap page"><SecondFactor /></div>;
  const wait = cars.filter((c) => c.status === "in_asteptare");
  return <div className="wrap page"><div className="head"><h1>Administrare</h1></div>{msg && <p className="note wait" role="alert">{msg}</p>}
    <h2>De aprobat ({wait.length})</h2>
    {wait.length ? wait.map((c) => <Review key={c.id} car={c} who={people[c.sellerId]} fail={setMsg} />) : <p className="soft" style={{ marginTop: 16 }}>Niciun anunț nu așteaptă aprobarea.</p>}
    <h2 style={{ marginTop: 56, marginBottom: 16 }}>Toate anunțurile ({cars.length})</h2>
    <div className="tablewrap"><table className="num"><thead><tr><th>Mașină</th><th>Vânzător</th><th>Preț</th><th>Stare</th></tr></thead><tbody>{cars.map((c) => <tr key={c.id}><td><Link className="link" href={`/masini/${c.id}`}>{carName(c)}</Link></td><td>{c.sellerName}</td><td>{eur(c.price)}</td><td><StatusTag s={c.status} /></td></tr>)}</tbody></table></div></div>;
}
function Review({ car, who, fail }: { car: Car; who?: Profile; fail: (m: string) => void }) {
  const [no, setNo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false);
  const send = async (ok: boolean) => { setBusy(true); fail(await review(car.id, ok, ok ? undefined : why.trim())); setBusy(false); };
  return <div className="item"><Photo id={car.photos[0]} alt="" sizes="132px" /><div><h3><Link href={`/masini/${car.id}`}>{carName(car)}</Link></h3><p className="num soft">{car.year}, {km(car.km)}, {eur(car.price)}</p><p className="soft small">{car.sellerName}, {car.sellerKind === "juridic" ? `firmă, CUI ${who?.cui ?? "necompletat"}` : "persoană fizică"}, {plural(car.photos.length, "fotografie", "fotografii")}{car.vin ? "" : ", fără VIN"}</p></div>
    {no ? <form className="row" onSubmit={(e) => { e.preventDefault(); if (why.trim()) void send(false); }}><label className="field">Motivul respingerii<input value={why} autoFocus maxLength={500} onChange={(e) => setWhy(e.target.value)} /></label><div className="row" style={{ alignSelf: "end" }}><button className="btn sm" disabled={busy || !why.trim()}>Respinge</button><button type="button" className="btn line sm" onClick={() => setNo(false)}>Renunță</button></div></form>
      : <div className="row"><button className="btn sm" disabled={busy} onClick={() => void send(true)}>Aprobă</button><button className="btn line sm" onClick={() => setNo(true)}>Respinge</button></div>}</div>;
}
