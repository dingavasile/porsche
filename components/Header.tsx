"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/site";
import { LIVE } from "@/lib/live";
import { actions, type Role, useStore } from "@/lib/store";
import { Close, Heart, Menu, User } from "./Icons";

const NAV = [["/masini", "Mașini"], ["/licitatii", "Licitații"], ["/dealeri", "Dealeri"], ["/finantare", "Finanțare"], ["/verificare-vin", "Verificare VIN"], ["/vinde", "Vinde"]];
const ROLES: [Role, string][] = [["vizitator", "Vizitator"], ["fizic", "Persoană fizică"], ["dealer", "Dealer"], ["admin", "Administrator"]];

export default function Header() {
  const path = usePathname();
  const { favs, role, me } = useStore();
  const [open, setOpen] = useState(false);
  const roleName = role === "vizitator" ? "Cont" : ROLES.find((r) => r[0] === role)![1];
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => { if (menu.current) menu.current.open = false; };
  useEffect(() => { setOpen(false); close(); }, [path]);
  useEffect(() => {
    const click = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { close(); setOpen(false); } };
    document.addEventListener("click", click); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, []);
  return (
    <header className={`top ${path === "/" ? "over" : ""}`}>
      <div className="wrap">
        <Link href="/" className="logo">{SITE.name}</Link>
        <nav id="meniu" className={`nav ${open ? "open" : ""}`} aria-label="Principal">
          {NAV.map(([h, t]) => <Link key={h} href={h} aria-current={path.startsWith(h) ? "page" : undefined}>{t}</Link>)}
        </nav>
        <div className="tools">
          <Link href="/favorite" className="icon" aria-label={`Favorite: ${favs.length}`}><Heart />{favs.length > 0 && <b>{favs.length}</b>}</Link>
          {LIVE ? <Link href="/cont" className="acc" aria-label={me ? "Contul meu" : "Intră în cont"}><User /><span>{me ? "Contul meu" : "Intră în cont"}</span></Link> : <details className="role" ref={menu}>
            <summary aria-label={roleName}><User /><span>{roleName}</span></summary>
            <div className="pop">
              <p>Prototip: alege cu ce rol vezi site-ul.</p>
              {ROLES.map(([r, t]) => <button key={r} aria-pressed={role === r} onClick={() => { actions.setRole(r); close(); }}>{t}</button>)}
              {(role === "fizic" || role === "dealer") && <Link href="/cont" onClick={close}><strong>Deschide contul</strong></Link>}
              {role === "admin" && <Link href="/admin" onClick={close}><strong>Deschide administrarea</strong></Link>}
            </div>
          </details>}
          <button className="icon burger" aria-expanded={open} aria-controls="meniu" aria-label={open ? "Închide meniul" : "Deschide meniul"} onClick={() => setOpen(!open)}>{open ? <Close /> : <Menu />}</button>
        </div>
      </div>
    </header>
  );
}
