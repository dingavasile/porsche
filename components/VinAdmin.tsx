"use client";
import { useState } from "react";
import { cleanVin, validVin } from "@/lib/format";
import { addVinEvent, deleteVinEvent, VIN_KINDS, type VinEvent, vinHistory } from "@/lib/live";
import Ask from "./Ask";
import { EventList } from "./VinHistory";
const empty = { kind: "Rulaj", at: "", km: "", source: "", note: "" };
export default function VinAdmin() {
  const [v, setV] = useState(""), [vin, setVin] = useState(""), [list, setList] = useState<VinEvent[]>([]), [f, setF] = useState(empty), [err, setErr] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false), [del, setDel] = useState<VinEvent | null>(null);
  const load = async (x: string) => { const l = await vinHistory(x); if (!l) return setErr("Registrul nu a putut fi citit."); setList(l); setVin(x); };
  const find = (e: React.FormEvent) => { e.preventDefault(); setOk(""); setErr(""); const x = cleanVin(v); if (!validVin(x)) { setVin(""); return setErr("Seria are 17 litere și cifre, fără I, O sau Q."); } void load(x); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setOk(""); setErr("");
    if (!f.at || f.at > new Date().toLocaleDateString("sv")) return setErr("Alege data documentului, nu mai târziu de azi."); if (f.source.trim().length < 2) return setErr("Scrie de unde vine informația."); if (f.kind === "Rulaj" && !f.km) return setErr("Scrie rulajul.");
    setBusy(true); const bad = await addVinEvent(vin, f); setBusy(false); if (bad) return setErr(bad); setF({ ...empty, source: f.source }); setOk("Înregistrarea a fost salvată și apare public la această serie."); void load(vin);
  };
  const inp = (k: "at" | "km" | "source" | "note", label: string, type = "text", hint = "") => <label className="field">{label}<input type={type} inputMode={k === "km" ? "numeric" : undefined} maxLength={k === "note" ? 500 : 80} value={f[k]} onChange={(e) => setF({ ...f, [k]: k === "km" ? e.target.value.replace(/\D/g, "").slice(0, 7) : e.target.value })} /><span className="hint">{hint}</span></label>;
  return <div className="stack" style={{ gap: 28 }}><p className="soft" style={{ maxWidth: "68ch" }}>Registrul tău de istoric. Adaugă aici ce vezi în documente: certificatul RAR Auto-Pass, facturi, un raport cumpărat. Cumpărătorii văd înregistrările în anunț și la Verificare VIN. Nu scrie nume, adrese sau numere de înmatriculare.</p>
    <form className="row" style={{ alignItems: "end" }} onSubmit={find}><label className="field" style={{ flex: "0 1 420px" }}>Serie VIN<input value={v} onChange={(e) => setV(e.target.value)} maxLength={24} autoComplete="off" spellCheck={false} /></label><button className="btn">Caută</button></form>
    {err && <p className="err" role="alert">{err}</p>}{ok && <p className="note ok" role="status">{ok}</p>}
    {vin && <div className="duo-admin"><section className="stack"><h2 className="num">{vin}</h2>{list.length ? <EventList list={list} onDelete={setDel} /> : <p className="soft">Nicio înregistrare pentru această serie.</p>}</section>
      <form className="stack" onSubmit={save} noValidate><h2>Adaugă o înregistrare</h2><fieldset className="field"><legend style={{ marginBottom: 8 }}>Tip</legend><div className="choice">{VIN_KINDS.map((k) => <label key={k}><input type="radio" name="vk" checked={f.kind === k} onChange={() => setF({ ...f, kind: k })} />{k}</label>)}</div></fieldset>
        <div className="form">{inp("at", "Data documentului", "date")}{inp("km", "Rulaj, în km", "text", f.kind === "Rulaj" ? "" : "Opțional")}{inp("source", "Sursa", "text", "De exemplu RAR Auto-Pass")}{inp("note", "Detalii", "text", "Opțional")}</div><div><button className="btn" disabled={busy}>Salvează înregistrarea</button></div></form></div>}
    <Ask open={!!del} title="Ștergi înregistrarea?" text="Dispare din registru și din anunț. Nu poate fi recuperată." yes="Șterge" onYes={() => { if (del?.id) void deleteVinEvent(del.id).then((bad) => (bad ? setErr(bad) : load(vin))); }} onClose={() => setDel(null)} /></div>;
}
