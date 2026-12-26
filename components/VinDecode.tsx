"use client";
import { useEffect, useState } from "react";
type D = { clean: boolean; maker?: string; make?: string; plant?: string; model?: string; year?: string; body?: string; cylinders?: string; litres?: string; hp?: string; fuel?: string };
export default function VinDecode({ vin }: { vin: string }) {
  const [d, setD] = useState<D | null | undefined>(undefined);
  useEffect(() => { let on = true; setD(undefined); fetch(`/api/vin?serie=${vin}`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((x) => { if (on) setD(x); }); return () => { on = false; }; }, [vin]);
  if (d === undefined) return <p role="status">Se caută în baza NHTSA.</p>;
  if (!d) return <p className="soft">Baza NHTSA nu răspunde acum. Încearcă mai târziu.</p>;
  const rows = ([["Producător", d.maker], ["Marcă", d.make], ["Fabrică", d.plant], ["Model", d.model], ["An de model", d.year], ["Caroserie", d.body], ["Cilindri", d.cylinders], ["Capacitate", d.litres && `${d.litres.replace(".", ",")} litri`], ["Putere", d.hp && `${Math.round(+d.hp * 1.01387)} CP`], ["Combustibil", d.fuel]] as [string, string | undefined][]).filter((r) => r[1]);
  return <div className="stack">{rows.length ? <dl className="specs">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl> : <p className="soft">Seria nu apare în baza NHTSA.</p>}{!d.clean && <p className="soft">Pentru mașinile construite pentru Europa, baza americană știe de obicei doar producătorul și fabrica.</p>}</div>;
}
