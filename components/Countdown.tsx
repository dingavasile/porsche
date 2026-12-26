"use client";
import { useEffect, useState } from "react";
import type { Car } from "@/lib/data";
import { endsAt, useStore } from "@/lib/store";
export function useLeft(car: Car) {
  const { startedAt, ready } = useStore();
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return ready && now ? Math.max(0, endsAt(car, startedAt) - now) : null;
}
export default function Countdown({ car }: { car: Car }) {
  const ms = useLeft(car);
  if (ms === null) return <>Licitație</>;
  if (ms === 0) return <>Licitație încheiată</>;
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, "0");
  return <>{d > 0 && `${d} ${d === 1 ? "zi" : "zile"} `}{p(Math.floor(s / 3600) % 24)}:{p(Math.floor(s / 60) % 60)}:{p(s % 60)}</>;
}
