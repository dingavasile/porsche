"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BODIES, type Car, DRIVES, FUELS } from "@/lib/data";
import { eur, km, plain, plural } from "@/lib/format";
import { topBid, useStore } from "@/lib/store";
import CarCard, { carName } from "./CarCard";
import Select, { type Option } from "./Select";

export default function Browse() {
  const { live, bids } = useStore();
  const sp = useSearchParams(), router = useRouter(), path = usePathname();
  const [open, setOpen] = useState(false);
  const g = (k: string) => sp.get(k) ?? "";
  const put = (k: string, v: string) => {
    const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k);
    if (k === "marca") n.delete("model");
    router.replace(`${path}${n.size ? `?${n}` : ""}`, { scroll: false });
  };
  // Textul stă local cât timp se scrie; URL-ul se actualizează după o scurtă pauză.
  const [q, setQ] = useState(g("q")), wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const putRef = useRef(put); putRef.current = put;
  useEffect(() => { clearTimeout(wait.current); setQ(sp.get("q") ?? ""); }, [sp]);
  useEffect(() => () => clearTimeout(wait.current), []);
  const typeQ = (v: string) => { setQ(v); clearTimeout(wait.current); wait.current = setTimeout(() => putRef.current("q", v), 250); };
  const price = (c: Car) => (c.auction ? topBid(c, bids) : c.price);
  const n = (k: string) => (g(k) && Number.isFinite(+g(k)) ? +g(k) : null);
  const words = plain(g("q")).split(/\s+/).filter(Boolean);
  const list = live.filter((c) => {
    const text = plain(`${carName(c)} ${c.color} ${c.city} ${c.year} ${c.drive ?? ""} ${(c.equipment ?? []).join(" ")}`);
    const min = n("pretmin"), max = n("pretmax"), an = n("an"), k = n("km");
    return words.every((w) => text.includes(w)) && (!g("marca") || c.make === g("marca")) && (!g("model") || c.model === g("model")) &&
      (!g("caroserie") || c.body === g("caroserie")) && (!g("combustibil") || c.fuel === g("combustibil")) && (!g("oras") || c.city === g("oras")) &&
      (!g("tractiune") || c.drive === g("tractiune")) && (!g("vanzator") || c.sellerKind === g("vanzator")) && (!g("tip") || (g("tip") === "licitatie") === !!c.auction) &&
      (min === null || price(c) >= min) && (max === null || price(c) <= max) && (an === null || c.year >= an) && (k === null || c.km <= k);
  });
  const sort = g("sort");
  list.sort((a, b) => sort === "ieftin" ? price(a) - price(b) : sort === "scump" ? price(b) - price(a) : sort === "km" ? a.km - b.km : sort === "nou" ? b.year - a.year : Number(!!b.promoted) - Number(!!a.promoted) || b.createdAt - a.createdAt);
  const uniq = (f: (c: Car) => string, src = live) => [...new Set(src.map(f))].sort((a, b) => a.localeCompare(b, "ro"));
  const sel = (k: string, label: string, opts: Option[], all = "Toate") =>
    <Select label={label} value={g(k)} onChange={(v) => put(k, v)} options={[["", all], ...opts]} />;
  const active = [...sp.keys()].filter((k) => k !== "sort").length;
  const prices = [40000, 60000, 80000, 100000, 120000, 160000, 220000, 300000].map((p) => [String(p), eur(p)] as [string, string]);
  return (
    <div className="wrap page">
      <div className="head"><h1>Mașini de vânzare</h1></div>
      <div className="browse">
        <div>
          <button className="btn line wide only-m" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Ascunde filtrele" : `Filtre${active ? ` (${active})` : ""}`}</button>
          <form className={`filters ${open ? "open" : ""}`} style={{ marginTop: open ? 20 : 0 }} onSubmit={(e) => e.preventDefault()} aria-label="Filtre">
            <label className="field">Caută<input type="search" value={q} placeholder="Model, dotare, oraș" onChange={(e) => typeQ(e.target.value)} /></label>
            {sel("marca", "Marcă", uniq((c) => c.make))}
            {g("marca") && sel("model", "Model", uniq((c) => c.model, live.filter((c) => c.make === g("marca"))))}
            <div className="two">{sel("pretmin", "Preț de la", prices, "Oricât")}{sel("pretmax", "Preț până la", prices, "Oricât")}</div>
            <div className="two">{sel("an", "An minim", ["2023", "2022", "2021", "2020", "2018", "2015", "2000"], "Oricare")}{sel("km", "Km maxim", ["10000", "25000", "50000", "100000"].map((x) => [x, km(+x)] as [string, string]), "Oricât")}</div>
            {sel("combustibil", "Combustibil", [...FUELS])}
            {sel("caroserie", "Caroserie", [...BODIES])}
            {sel("tractiune", "Tracțiune", [...DRIVES])}
            {sel("oras", "Oraș", uniq((c) => c.city))}
            {sel("vanzator", "Vânzător", [["fizic", "Persoană fizică"], ["juridic", "Dealer"]], "Oricare")}
            {sel("tip", "Tip vânzare", [["fix", "Preț fix"], ["licitatie", "Licitație"]])}
            {active > 0 && <button type="button" className="btn line" onClick={() => router.replace(path, { scroll: false })}>Șterge filtrele</button>}
          </form>
        </div>
        <div>
          <div className="row between" style={{ marginBottom: 24 }}>
            <p role="status">{plural(list.length, "mașină", "mașini")}</p>
            <Select className="field sort" label="Ordonează" value={sort} onChange={(v) => put("sort", v)} options={[["", "Recomandate"], ["ieftin", "Preț crescător"], ["scump", "Preț descrescător"], ["nou", "Cele mai noi"], ["km", "Kilometri puțini"]]} />
          </div>
          {list.length ? <><h2 className="sr">Rezultate</h2><div className="grid">{list.map((c, i) => <CarCard key={c.id} car={c} eager={i < 3} />)}</div></>
            : <div className="empty"><h2>Nicio mașină nu se potrivește</h2><p className="soft">Mărește bugetul sau scoate unul dintre filtre.</p><button className="btn" onClick={() => router.replace(path, { scroll: false })}>Șterge filtrele</button></div>}
        </div>
      </div>
    </div>
  );
}
