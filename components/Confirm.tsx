"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { explain, LIVE, sb } from "@/lib/live";
/** Linkul din e-mail cere un clic aici: programele care deschid automat linkurile nu mai consumă codul. */
export default function Confirm() {
  const q = useSearchParams(), router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const token_hash = q.get("token_hash") ?? "", reset = q.get("type") === "recovery";
  if (!LIVE || !token_hash) return <div className="wrap page"><div className="empty"><h1>Linkul nu este complet</h1><p className="soft">Deschide din nou linkul din e-mail sau cere unul nou.</p><Link className="btn" href="/cont">Mergi la cont</Link></div></div>;
  const go = async () => {
    setBusy(true); setErr("");
    try { const { error } = await sb().auth.verifyOtp({ token_hash, type: reset ? "recovery" : "email" }); if (error) setErr(/expired|invalid|not found/i.test(error.message) ? "Linkul a expirat sau a fost deja folosit. Intră în cont sau cere un link nou." : explain(error)); else return router.replace("/cont"); }
    catch (e) { setErr(explain(e)); }
    setBusy(false);
  };
  return <div className="wrap page"><div className="empty"><h1>{reset ? "Alege o parolă nouă" : "Activează contul"}</h1><p className="soft">{reset ? "Continuă ca să setezi parola. Dacă nu ai cerut resetarea, închide pagina." : "Mai ai un singur pas. Dacă nu ai creat tu contul, închide pagina."}</p>
    {err ? <><p className="err" role="alert">{err}</p><Link className="btn" href="/cont">Mergi la cont</Link></> : <button className="btn" disabled={busy} onClick={() => void go()}>{busy ? "Se verifică" : reset ? "Continuă" : "Activează contul"}</button>}</div></div>;
}
