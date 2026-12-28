"use client";
import Link from "next/link";
import type { Car } from "@/lib/data";
import { eur, km } from "@/lib/format";
import { actions, topBid, useStore } from "@/lib/store";
import { Heart } from "./Icons";
import Photo from "./Photo";
import Countdown from "./Countdown";

export const carName = (c: Pick<Car, "make" | "model" | "trim">) => [c.make, c.model, c.trim].filter(Boolean).join(" ");
export function FavButton({ id, name }: { id: string; name: string }) {
  const { favs } = useStore();
  const on = favs.includes(id);
  return <button className="icon fav" aria-pressed={on} aria-label={`${on ? "Scoate din" : "Adaugă la"} favorite: ${name}`} onClick={() => actions.toggleFav(id)}><Heart /></button>;
}
export default function CarCard({ car, sizes = "(max-width: 700px) 100vw, 33vw", eager, note }: { car: Car; sizes?: string; eager?: boolean; note?: string }) {
  const { bids } = useStore();
  return (
    <article className="card">
      <div className="shot"><Photo id={car.photos[0]} alt={`${carName(car)}, ${car.color.toLowerCase()}`} sizes={sizes} eager={eager} />
        {car.example ? <span className="tag">Exemplu</span> : car.auction ? <span className="tag num"><Countdown car={car} /></span> : car.promoted && <span className="tag">Promovat</span>}</div>
      <FavButton id={car.id} name={carName(car)} />
      <div className="stack" style={{ gap: 6 }}>
        <h3><Link href={`/masini/${car.id}`}>{carName(car)}</Link></h3>
        <p className="soft num">{car.year}, {km(car.km)}, {car.hp} CP, {car.fuel.toLowerCase()}</p>
        <p className="price num">{car.auction ? <><span className="soft small">{bids[car.id]?.length ? "Ofertă curentă" : "Pornire de la"} </span>{eur(topBid(car, bids))}</> : eur(car.price)}</p>
        <p className="soft small">{car.city}, {car.sellerKind === "juridic" ? car.sellerName : "persoană fizică"}</p>
        {note && <p className="tag num">{note}</p>}
      </div>
    </article>
  );
}
