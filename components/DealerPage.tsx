"use client";
import { plural } from "@/lib/format";
import { useStore } from "@/lib/store";
import CarCard from "./CarCard";
export default function DealerPage({ id }: { id: string }) {
  const { live, dealers } = useStore(); const d = dealers.find((x) => x.id === id)!; const cars = live.filter((c) => c.sellerId === id);
  return <div className="wrap page"><div className="head"><div><h1>{d.name}</h1><p className="lead">{d.about}</p><p className="row"><span className={`tag ${d.verified ? "ok" : "wait"}`}>{d.verified ? "Verificat" : "În verificare"}</span>{d.city}, din {d.since}</p></div></div>
    <h2 style={{ marginBottom: 28 }}>{plural(cars.length, "mașină", "mașini")} în stoc</h2><div className="grid">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div></div>;
}
