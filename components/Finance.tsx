"use client";
import { useState } from "react";
import { eur, monthly } from "@/lib/format";
type R = { label: string; val: string; v: number; f: (n: number) => void; min: number; max: number; step: number };
export const Range = ({ label, val, v, f, min, max, step }: R) =>
  <label className="range"><span className="num">{label}<strong>{val}</strong></span><input type="range" min={min} max={max} step={step} value={v} aria-valuetext={val} onChange={(e) => f(+e.target.value)} /></label>;
export default function Finance({ price }: { price: number }) {
  const [down, setDown] = useState(25), [res, setRes] = useState(20), [months, setMonths] = useState(48), [rate, setRate] = useState(8.5);
  const base = price;
  const m = monthly(base, down, res, months, rate);
  const R = (label: string, val: string, v: number, f: (n: number) => void, min: number, max: number, step: number) => <Range {...{ label, val, v, f, min, max, step }} />;
  return (
    <div className="calc">
      <div className="stack">
        {R("Avans", `${down}% (${eur(base * down / 100)})`, down, setDown, 0, 60, 5)}
        {R("Valoare reziduală", `${res}% (${eur(base * res / 100)})`, res, setRes, 0, 40, 5)}
        {R("Perioadă", `${months} de luni`, months, setMonths, 24, 72, 12)}
        {R("Dobândă anuală", `${rate.toFixed(1).replace(".", ",")}%`, rate, setRate, 3, 15, 0.1)}
      </div>
      <div className="stack" style={{ alignContent: "start" }} aria-live="polite">
        <p className="soft">Rată lunară estimată</p>
        <p className="num" style={{ fontSize: "2.6rem", fontWeight: 560, fontStretch: "112%", lineHeight: 1 }}>{eur(m)}</p>
        <p className="num">Total plătit: {eur(base * (down + res) / 100 + m * months)}</p>
        <p className="soft small">Calcul orientativ cu dobânda aleasă de tine. Nu include asigurări, taxe sau comisioane și nu este o ofertă de creditare.</p>
      </div>
    </div>
  );
}
