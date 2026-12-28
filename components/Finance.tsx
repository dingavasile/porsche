"use client";
import { useState } from "react";
import { eur, monthly } from "@/lib/format";
import Range from "./Range";
export default function Finance({ price }: { price: number }) {
  const [down, setDown] = useState(25), [res, setRes] = useState(20), [months, setMonths] = useState(48), [rate, setRate] = useState(8.5);
  const m = monthly(price, down, res, months, rate);
  return (
    <div className="calc">
      <div className="stack">
        <Range label="Avans" val={`${down}% (${eur(price * down / 100)})`} value={down} onChange={setDown} min={0} max={60} step={5} />
        <Range label="Valoare reziduală" val={`${res}% (${eur(price * res / 100)})`} value={res} onChange={setRes} min={0} max={40} step={5} />
        <Range label="Perioadă" val={`${months} de luni`} value={months} onChange={setMonths} min={24} max={72} step={12} />
        <Range label="Dobândă anuală" val={`${rate.toFixed(1).replace(".", ",")}%`} value={rate} onChange={setRate} min={3} max={15} step={0.1} />
      </div>
      <div className="stack" style={{ alignContent: "start" }} aria-live="polite">
        <p className="soft">Rată lunară estimată</p>
        <p className="num" style={{ fontSize: "2.6rem", fontWeight: 560, fontStretch: "112%", lineHeight: 1 }}>{eur(m)}</p>
        <p className="num">Total plătit: {eur(price * (down + res) / 100 + m * months)}</p>
        <p className="soft small">Calcul orientativ cu dobânda aleasă de tine. Nu include asigurări, taxe sau comisioane și nu este o ofertă de creditare.</p>
      </div>
    </div>
  );
}
