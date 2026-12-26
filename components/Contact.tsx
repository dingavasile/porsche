"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { OPERATOR, operator, SITE } from "@/lib/site";
import Select from "./Select";

const WHY = ["Mașina nu există sau pare înșelătorie", "Mașină furată sau serie modificată", "Date false despre rulaj sau daune", "Folosește datele sau fotografiile mele", "Alt conținut ilegal"];
/** Sesizarea pleacă din aplicația de e-mail a vizitatorului: rămâne cu o copie, iar noi nu mai stocăm nimic în plus. */
export default function Contact() {
  const id = useSearchParams().get("anunt") ?? "", [why, setWhy] = useState(WHY[0]), [err, setErr] = useState(""), [msg, setMsg] = useState("");
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setMsg(""); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? "").trim();
    if (!s("link")) return setErr("Adaugă linkul anunțului.");
    if (s("text").length < 20) return setErr("Explică problema în cel puțin 20 de caractere.");
    if (s("name").length < 2) return setErr("Scrie numele.");
    if (!f.get("ok")) return setErr("Confirmă că informațiile sunt corecte.");
    if (!OPERATOR.email) return setErr("Adresa de contact nu este încă setată.");
    setErr(""); setMsg("Am deschis mesajul în aplicația ta de e-mail. Sesizarea ajunge la noi după ce îl trimiți.");
    location.href = `mailto:${OPERATOR.email}?subject=${encodeURIComponent(`Sesizare anunț: ${why}`)}&body=${encodeURIComponent(`Anunț: ${s("link")}\nMotiv: ${why}\n\n${s("text")}\n\nNume: ${s("name")}\nDeclar că, după cunoștința mea, informațiile sunt corecte și complete.`)}`;
  };
  return <div className="wrap page"><h1>Contact și sesizări</h1><p className="lead" style={{ margin: "16px 0 40px" }}>Ne poți scrie în română sau în engleză. Îți răspunde o persoană.</p>
    <div className="duo" style={{ alignItems: "start" }}>
      <form className="stack" onSubmit={send} noValidate><h2 style={{ fontSize: "1.45rem" }}>Semnalează un anunț</h2>
        <label className="field">Linkul anunțului<input name="link" type="url" defaultValue={/^[\w-]{1,64}$/.test(id) ? `${SITE.url}/masini/${id}` : ""} /></label>
        <Select label="Motiv" value={why} onChange={setWhy} options={WHY} />
        <label className="field">Ce este în neregulă<textarea name="text" maxLength={1200} /></label>
        <label className="field">Numele tău<input name="name" autoComplete="name" maxLength={80} /></label>
        <label className="check"><input type="checkbox" name="ok" />Declar că, după cunoștința mea, informațiile sunt corecte și complete.</label>
        {err && <p className="err" role="alert">{err}</p>}{msg && <p className="note ok" role="status">{msg}</p>}
        <div><button className="btn">Pregătește e-mailul</button></div></form>
      <div className="stack"><h2 style={{ fontSize: "1.45rem" }}>Date de contact</h2><dl className="specs" style={{ gridTemplateColumns: "1fr" }}>{([["Administrator", "name"], ["Forma juridică", "form"], ["Număr CVR", "cvr"], ["Adresă", "address"], ["E-mail", "email"], ["Telefon", "phone"]] as const).map(([t, k]) => <div key={k}><dt>{t}</dt><dd>{operator(k)}</dd></div>)}</dl>
        <p className="soft">Adresa de e-mail este și punctul unic de contact pentru utilizatori și autorități, conform Regulamentului (UE) 2022/2065.</p><h2 style={{ fontSize: "1.45rem" }}>Ce urmează după o sesizare</h2><p>Confirmăm primirea, verificăm anunțul și îți comunicăm decizia. Dacă ascundem anunțul, vânzătorul află motivul și poate contesta.</p></div>
    </div></div>;
}
