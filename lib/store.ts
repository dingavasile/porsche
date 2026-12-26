"use client";
import { useMemo, useSyncExternalStore } from "react";
import { type Car, type Deal, DEALERS, DEFAULT_DEALS, PRIVATE_USER, SEED_CARS } from "./data";
import { LIVE, useLive } from "./live";

/**
 * Starea prototipului trăiește în localStorage. Cu Supabase conectat (LIVE), conturile și
 * anunțurile vin din lib/live.ts, iar mașinile demo rămân doar ca exemple.
 */
const EXAMPLES = SEED_CARS.filter((c) => c.status === "activ").map((c) => ({ ...c, example: true }));
export type Role = "vizitator" | "fizic" | "dealer" | "admin";
export type Lead = { id: string; carId: string; kind: "mesaj" | "vizionare"; name: string; phone: string; text: string; date?: string; at: number };
export type Bid = { amount: number; mine: boolean; at: number };
export type State = {
  role: Role; startedAt: number; cars: Car[]; patches: Record<string, Partial<Car>>; favs: string[];
  leads: Lead[]; bids: Record<string, Bid[]>; deals: Record<string, Deal>; verified: Record<string, boolean>;
};
const KEY = "auto-demo-v1";
const initial: State = { role: "vizitator", startedAt: 0, cars: [], patches: {}, favs: [], leads: [], bids: {}, deals: DEFAULT_DEALS, verified: {} };
let state = initial, loaded = false;
const subs = new Set<() => void>();

function load() {
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...initial, ...JSON.parse(raw) }; } catch { /* stocare indisponibilă */ }
  if (!state.startedAt) state = { ...state, startedAt: Date.now() };
}
/** Întoarce false dacă browserul nu a putut salva (de exemplu, stocare plină). */
function set(fn: (s: State) => Partial<State>): boolean {
  if (!loaded) load();
  const next = { ...state, ...fn(state) };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { return false; }
  state = next; subs.forEach((f) => f());
  return true;
}
function subscribe(f: () => void) {
  subs.add(f);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { load(); f(); } };
  window.addEventListener("storage", onStorage);
  return () => { subs.delete(f); window.removeEventListener("storage", onStorage); };
}
export function useStore() {
  const l = useLive();
  const s = useSyncExternalStore(subscribe, () => { if (!loaded) load(); return state; }, () => initial);
  const cars = useMemo(() => LIVE ? [...l.cars, ...EXAMPLES] : [...s.cars, ...SEED_CARS].map((c) => (s.patches[c.id] ? { ...c, ...s.patches[c.id] } : c)), [s.cars, s.patches, l.cars]);
  const dealers = useMemo(() => DEALERS.map((d) => ({ ...d, verified: s.verified[d.id] ?? d.verified })), [s.verified]);
  const role: Role = !LIVE ? s.role : l.admin ? "admin" : "vizitator";
  const me = LIVE ? l.profile : currentSeller(s.role);
  return { ...s, role, me, bids: LIVE ? NO_BIDS : s.bids, ready: LIVE ? l.ready : s.startedAt > 0, allCars: cars, live: useMemo(() => cars.filter((c) => c.status === "activ" && !c.hidden), [cars]), dealers };
}
const NO_BIDS: Record<string, Bid[]> = {};
const uid = () => Math.random().toString(36).slice(2, 9);
export const actions = {
  setRole: (role: Role) => set(() => ({ role })),
  toggleFav: (id: string) => set((s) => ({ favs: s.favs.includes(id) ? s.favs.filter((x) => x !== id) : [...s.favs, id] })),
  addCars: (cars: Omit<Car, "id" | "createdAt" | "status">[]) => set((s) => ({ cars: [...cars.map((c) => ({ ...c, id: `anunt-${uid()}`, status: "in_asteptare" as const, createdAt: Date.now() })), ...s.cars] })),
  patchCar: (id: string, p: Partial<Car>) => set((s) => ({ patches: { ...s.patches, [id]: { ...s.patches[id], ...p } } })),
  addLead: (l: Omit<Lead, "id" | "at">) => set((s) => ({ leads: [{ ...l, id: uid(), at: Date.now() }, ...s.leads] })),
  bid: (id: string, amount: number) => set((s) => ({ bids: { ...s.bids, [id]: [{ amount, mine: true, at: Date.now() }, ...(s.bids[id] ?? [])] } })),
  setDeal: (id: string, d: Deal) => set((s) => ({ deals: { ...s.deals, [id]: d } })),
  verify: (id: string, v: boolean) => set((s) => ({ verified: { ...s.verified, [id]: v } })),
  reset: () => set(() => ({ ...initial, startedAt: Date.now() })),
};
export const BID_STEP = 500;
export const topBid = (c: Car, bids: Record<string, Bid[]>) => bids[c.id]?.[0]?.amount ?? c.auction?.start ?? 0;
export const endsAt = (c: Car, startedAt: number) => (c.id.startsWith("anunt-") ? c.createdAt : startedAt) + (c.auction?.endsInHours ?? 0) * 36e5;
export function currentSeller(role: Role) {
  if (role === "dealer") return { id: DEALERS[0].id, name: DEALERS[0].name, kind: "juridic" as const };
  if (role === "fizic") return { ...PRIVATE_USER, kind: "fizic" as const };
  return null;
}
