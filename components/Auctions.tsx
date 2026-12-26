"use client";
import { eur } from "@/lib/format";
import { BID_STEP, useStore } from "@/lib/store";
import CarCard from "./CarCard";
export default function Auctions() {
  const { live } = useStore(); const cars = live.filter((c) => c.auction).sort((a, b) => a.auction!.endsInHours - b.auction!.endsInHours);
  return <div className="wrap page"><div className="head"><div><h1>Licitații</h1><p className="lead">Pasul minim este {eur(BID_STEP)}. Cine câștigă stabilește vizionarea și plata direct cu vânzătorul.</p></div></div>
    {cars.length ? <><h2 className="sr">Licitații active</h2><div className="grid">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div></> : <div className="empty"><h2>Nicio licitație activă</h2></div>}</div>;
}
