"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { eur, plural } from "@/lib/format";
import { endsAt, useStore } from "@/lib/store";
import { BODIES } from "@/lib/data";
import CarCard from "./CarCard";
import Photo from "./Photo";
import Select from "./Select";

export default function Home() {
  const { live, dealers, ready, startedAt } = useStore();
  const bidding = live.filter((c) => c.auction && (!ready || endsAt(c, startedAt) > Date.now()));
  const router = useRouter();
  const sale = live.filter((c) => !c.auction), promo = sale.filter((c) => c.promoted), rest = sale.filter((c) => !c.promoted);
  const top = [...promo, ...rest].slice(0, 5);
  const makes = [...new Set(live.map((c) => c.make))].sort().map((m) => [m, live.filter((c) => c.make === m).length] as const);
  const search = (f: FormData) => {
    const q = new URLSearchParams(); f.forEach((v, k) => v && q.set(k, String(v)));
    router.push(`/masini${q.size ? `?${q}` : ""}`);
  };
  return (
    <>
      <section className="hero">
        <div className="bg"><Photo id="1778432999466-1f0a0705d481" alt="Porsche 911 GT2 RS pe un drum de munte" eager /></div>
        <div className="wrap">
          <h1>Mașina ta de duminică.</h1>
          <form className="quick" action={search}>
            <Select className="q" name="marca" label="Marcă" options={[["", "Toate mărcile"], ...makes.map(([m]) => m)]} />
            <Select className="q" name="caroserie" label="Caroserie" options={[["", "Oricare"], ...BODIES]} />
            <Select className="q" name="pretmax" label="Buget maxim" options={[["", "Fără limită"], ...[80000, 120000, 160000, 220000].map((p) => [String(p), eur(p)] as [string, string])]} />
            <button className="btn">Caută mașini</button>
          </form>
        </div>
      </section>
      <section className="wrap section">
        <div className="head"><h2>Recomandate acum</h2><Link className="link" href="/masini">Vezi {plural(live.length, "mașină", "mașini")}</Link></div>
        <div className="feature" style={{ marginBottom: 44 }}>{top.slice(0, 2).map((c, i) => <CarCard key={c.id} car={c} sizes={i ? "(max-width:760px) 100vw, 38vw" : "(max-width:760px) 100vw, 62vw"} />)}</div>
        <div className="grid">{top.slice(2).map((c) => <CarCard key={c.id} car={c} />)}</div>
      </section>
      <section className="wrap" style={{ paddingBottom: "clamp(56px,8vw,120px)" }}>
        <h2 style={{ marginBottom: 20 }}>Alege după marcă</h2>
        <div className="makes">{makes.map(([m, n]) => <Link key={m} href={`/masini?marca=${encodeURIComponent(m)}`}>{m}<span>{plural(n, "mașină", "mașini")}</span></Link>)}</div>
      </section>
      {bidding.length > 0 && <section className="dark"><div className="wrap section">
        <div className="head"><div><h2>Licitații în desfășurare</h2><p className="lead">Istoricul e la vedere, iar oferta curentă la fel.</p></div><Link className="link" href="/licitatii">Toate licitațiile</Link></div>
        <div className="grid">{bidding.map((c) => <CarCard key={c.id} car={c} />)}</div>
      </div></section>}
      <section className="wrap section">
        <h2 style={{ marginBottom: 32 }}>Vinzi o mașină?</h2>
        <div className="split">
          <div className="panel"><h3>Persoană fizică</h3><ul className="ticks"><li>Anunț complet, în șase pași</li><li>Mesaje și programări într-un singur loc</li><li>Vânzare la preț fix sau prin licitație</li></ul><Link className="btn" href="/vinde">Adaugă mașina</Link></div>
          <div className="panel"><h3>Dealer sau companie</h3><ul className="ticks"><li>Condiții comerciale stabilite individual</li><li>Import de stoc din fișier CSV</li><li>Pagină proprie și insignă după verificarea CUI</li></ul><Link className="btn" href="/vinde?tip=juridic">Vinde ca firmă</Link></div>
        </div>
      </section>
      <section className="wrap" style={{ paddingBottom: "clamp(56px,8vw,120px)" }}>
        <h2 style={{ marginBottom: 32 }}>Ce verificăm înainte de publicare</h2>
        <ul className="trust">
          <li><h3>Anunțul</h3><p className="soft">Un administrator citește fiecare anunț și îl aprobă sau îl trimite înapoi, cu motivul scris.</p></li>
          <li><h3>Firma</h3><p className="soft">Dealerii primesc insigna „Verificat” abia după controlul CUI-ului.</p></li>
          <li><h3>Mașina</h3><p className="soft">Seria VIN, numărul de proprietari și istoricul scris de vânzător apar în pagina anunțului.</p></li>
        </ul>
      </section>
      <section className="wrap" style={{ paddingBottom: "clamp(56px,8vw,120px)" }}>
        <div className="head"><h2>Dealeri</h2><Link className="link" href="/dealeri">Toți dealerii</Link></div>
        <div className="makes">{dealers.map((d) => <Link key={d.id} href={`/dealeri/${d.id}`}>{d.name}<span>{d.city}</span></Link>)}</div>
      </section>
    </>
  );
}
