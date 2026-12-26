"use client";
import { useEffect, useState } from "react";
import { num } from "@/lib/format";
type Rate = { rate: number; date: string };
let once: Promise<Rate | null> | null = null;
export default function Lei({ eur }: { eur: number }) {
  const [r, setR] = useState<Rate | null>(null);
  useEffect(() => { once ??= fetch("/api/curs").then((x) => (x.ok ? x.json() : null)).catch(() => null); void once.then(setR); }, []);
  return r?.rate ? <p className="soft small num">Aproximativ {num(eur * r.rate)} lei, la cursul BNR din {r.date.split("-").reverse().join(".")}</p> : null;
}
