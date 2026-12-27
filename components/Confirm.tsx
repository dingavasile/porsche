"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { explain, LIVE, sb } from "@/lib/live";
const KINDS = {
  email: ["Activează contul", "Mai ai un singur pas. Dacă nu ai creat tu contul, închide pagina.", "Activează contul"],
  recovery: ["Alege o parolă nouă", "Continuă ca să setezi parola. Dacă nu ai cerut resetarea, închide pagina.", "Continuă"],
  invite: ["Acceptă invitația", "Contul se activează după ce continui. Dacă nu te așteptai la invitație, închide pagina.", "Acceptă invitația"],
  magiclink: ["Intră în cont", "Continuă ca să intri în cont. Dacă nu ai cerut linkul, închide pagina.", "Intră în cont"],
  email_change: ["Confirmă noua adresă", "Dacă ai primit câte un mesaj pe ambele adrese, confirmă din amândouă. Dacă nu ai cerut schimbarea, închide pagina.", "Confirmă schimbarea"],
} as const;
type Kind = keyof typeof KINDS;
/** Linkul din e-mail cere un clic aici: programele care deschid automat linkurile nu mai consumă codul. */
export default function Confirm() {
  const q = useSearchParams(), router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const token_hash = q.get("token_hash") ?? "", asked = q.get("type") ?? "", kind: Kind = asked in KINDS ? (asked as Kind) : "email", [title, text, cta] = KINDS[kind];
  if (!LIVE || !token_hash) return <div className="wrap page"><div className="empty"><h1>Linkul nu este complet</h1><p className="soft">Deschide din nou linkul din e-mail sau cere unul nou.</p><Link className="btn" href="/cont">Mergi la cont</Link></div></div>;
  const go = async () => {
    setBusy(true); setErr("");
    try { const { error } = await sb().auth.verifyOtp({ token_hash, type: kind }); if (error) setErr(/expired|invalid|not found/i.test(error.message) ? "Linkul a expirat sau a fost deja folosit. Intră în cont sau cere un link nou." : explain(error)); else return router.replace("/cont"); }
    catch (e) { setErr(explain(e)); }
    setBusy(false);
  };
  return <div className="wrap page"><div className="empty"><h1>{title}</h1><p className="soft">{text}</p>
    {err ? <><p className="err" role="alert">{err}</p><Link className="btn" href="/cont">Mergi la cont</Link></> : <button className="btn" disabled={busy} onClick={() => void go()}>{busy ? "Se verifică" : cta}</button>}</div></div>;
}
