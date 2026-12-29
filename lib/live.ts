"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import type { Car, Extra, SellerKind } from "./data";

/** Fără cele două variabile de mediu, site-ul rămâne prototipul demo. */
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const LIVE = !!(URL_ && KEY);
export type Profile = { id: string; kind: SellerKind; name: string; phone: string; cui: string | null };
export type LiveState = { ready: boolean; error: boolean; email: string; since: string; profile: Profile | null; account: MyAccount | null; listed: boolean; admin: boolean; recovery: boolean; cars: Car[] };
const initial: LiveState = { ready: false, error: false, email: "", since: "", profile: null, account: null, listed: false, admin: false, recovery: false, cars: [] };
let state = initial, client: SupabaseClient | null = null, run = 0;
const subs = new Set<() => void>();
const put = (p: Partial<LiveState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

export function sb() {
  if (!client) {
    client = createClient(URL_!, KEY!);
    // Apelurile către Supabase nu au voie direct în acest callback, de aceea setTimeout. La pornire vin două evenimente, dar citim datele o dată.
    let timer: ReturnType<typeof setTimeout> | undefined;
    client.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") put({ recovery: true }); if (event !== "TOKEN_REFRESHED") { clearTimeout(timer); timer = setTimeout(() => void reload(), 0); } });
  }
  return client;
}
const COLS = "id,seller_id,seller_name,seller_kind,make,model,trim,year,price,km,fuel,body,gearbox,hp,color,city,owners,vin_public,text,photos,first_reg,cc,drive,euro,vat,service,damage,itp,warranty,whatsapp,equipment,history,hidden,seller_verified,status,reject_reason,created_at,published_at";
const photoLink = (path: string) => `${URL_}/storage/v1/object/public/fotografii/${path}`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toCar = (r: any, vins: Record<string, string> = {}): Car => ({ id: r.id, sellerId: r.seller_id, sellerName: r.seller_name, sellerKind: r.seller_kind, make: r.make, model: r.model, trim: r.trim, year: r.year, price: r.price, km: r.km, fuel: r.fuel, body: r.body, gearbox: r.gearbox, hp: r.hp, color: r.color, city: r.city, owners: r.owners ?? undefined, vin: vins[r.id] ?? r.vin_public ?? undefined, text: r.text, phone: "", photos: r.photos.map(photoLink), firstReg: r.first_reg ?? undefined, cc: r.cc ?? undefined, drive: r.drive ?? undefined, euro: r.euro ?? undefined, vat: r.vat, service: r.service ?? undefined, damage: r.damage ?? undefined, itp: r.itp ?? undefined, warranty: r.warranty ?? undefined, whatsapp: r.whatsapp, equipment: r.equipment, history: r.history.length ? r.history.map((x: { year: number; km: number | null; text: string }) => ({ ...x, km: x.km ?? undefined })) : undefined, hidden: r.hidden, sellerVerified: r.seller_verified, status: r.status, rejectReason: r.reject_reason ?? undefined, createdAt: Date.parse(r.published_at ?? r.created_at) });

export async function reload() {
  const mine = ++run, s = sb();
  try {
    const { data: { session } } = await s.auth.getSession(); const uid = session?.user.id;
    const [list, prof, listed, level, acc, vins] = await Promise.all([
      s.from("listings").select(COLS).order("created_at", { ascending: false }).limit(1000),
      uid ? s.from("profiles").select("id,kind,name,phone,cui").eq("id", uid).maybeSingle() : null,
      uid ? s.rpc("admin_listed") : null, uid ? s.auth.mfa.getAuthenticatorAssuranceLevel() : null, uid ? s.rpc("my_account") : null, uid ? s.rpc("full_vins") : null]);
    if (mine !== run) return;
    if (list.error || prof?.error || listed?.error) throw list.error ?? prof?.error ?? listed?.error;
    if (acc?.error || vins?.error) throw acc?.error ?? vins?.error;
    const isListed = listed?.data === true;
    put({ ready: true, error: false, email: session?.user.email ?? "", since: session?.user.created_at ?? "", profile: prof?.data ?? null, account: (acc?.data as MyAccount | null) ?? null, listed: isListed, admin: isListed && level?.data?.currentLevel === "aal2", cars: list.data!.map((r) => toCar(r, vins?.data ?? undefined)) });
  } catch { if (mine === run) put({ ready: true, error: true }); }
}
let started = false;
const subscribe = (f: () => void) => { subs.add(f); if (LIVE && !started) { started = true; sb(); } return () => { subs.delete(f); }; };
export const useLive = () => useSyncExternalStore(subscribe, () => state, () => initial);
export const endRecovery = () => put({ recovery: false });

const TEXTS: [RegExp, string][] = [
  [/invalid login/i, "E-mailul sau parola nu sunt corecte."], [/not confirmed/i, "Confirmă întâi adresa din e-mailul primit."],
  [/rate limit|security purposes|too many/i, "Prea multe încercări. Așteaptă puțin și încearcă din nou."], [/password.*(least|short|weak|contain|pwned)|weak/i, "Alege o parolă mai puternică, de cel puțin 10 caractere."],
  [/current password|current_password/i, "Parola actuală nu este corectă."], [/aal2|insufficient/i, "Intră întâi în Administrare cu codul din telefon, apoi schimbă parola."],
  [/different from the old/i, "Alege o parolă diferită de cea veche."], [/not authorized|sending|hook|nu a putut fi trimis/i, "E-mailul nu a putut fi trimis. Încearcă din nou peste câteva minute."], [/totp|mfa|factor/i, "Codul nu este corect. Folosește codul afișat acum în aplicație."],
  [/captcha/i, "Verificarea anti-robot nu a reușit. Încearcă din nou."], [/limita_zilnica/, "Ai trimis prea multe anunțuri astăzi. Încearcă din nou mâine."], [/limita_telefoane/, "Ai văzut multe numere de telefon într-un timp scurt. Încearcă din nou mai târziu."],
  [/limita_anunturi/, "Ai atins limita de anunțuri din cont. Marchează o mașină ca vândută sau cere o limită mai mare."], [/cont_suspendat/, "Contul este suspendat. Vezi motivul în contul tău."], [/dotare_invalida/, "O dotare are un text prea scurt sau prea lung."], [/istoric_invalid/, "Un rând din istoric nu este corect. Verifică anul, kilometrii și textul."], [/fotografie_invalida|row-level|mime|size/i, "O fotografie nu a putut fi salvată. Scoate-o și încearcă din nou."],
  [/fara_cont|JWT|session/i, "Sesiunea a expirat. Intră din nou în cont."], [/fetch|network/i, "Nu există conexiune cu serverul. Încearcă din nou."],
];
export const explain = (e: unknown) => { const m = String((e as { message?: string })?.message ?? e); return TEXTS.find(([r]) => r.test(m))?.[1] ?? "Ceva nu a mers. Încearcă din nou."; };
/** Întoarce textul erorii sau "" dacă a reușit. */
async function done(p: PromiseLike<{ error: unknown }>) { try { const { error } = await p; if (error) return explain(error); await reload(); return ""; } catch (e) { return explain(e); } }

/** Cere serverului să trimită e-mailurile puse în coadă de bază. Nu așteptăm: anunțul e salvat și dacă e-mailul întârzie. */
const mails = (e = "") => { if (!e) void fetch("/api/email", { method: "POST", keepalive: true }).catch(() => {}); return e; };

export type NewListing = Pick<Car, "make" | "model" | "trim" | "year" | "price" | "km" | "fuel" | "body" | "gearbox" | "hp" | "color" | "city" | "owners" | "vin" | "text" | "phone" | "history"> & Extra;
export async function publish(car: NewListing, images: string[]): Promise<string> {
  const s = sb(), box = s.storage.from("fotografii"), uid = state.profile?.id, paths: string[] = [];
  if (!uid) return explain("session");
  try {
    for (const src of images) {
      const path = `${uid}/${crypto.randomUUID()}.jpg`, blob = await (await fetch(src)).blob();
      const { error } = await box.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" }); if (error) throw error;
      paths.push(path);
    }
    const { make, model, trim, year, price, km, fuel, body, gearbox, hp, color, city, owners, vin, text, phone } = car;
    const extra = { first_reg: car.firstReg ?? null, cc: car.cc ?? null, drive: car.drive ?? null, euro: car.euro ?? null, vat: !!car.vat, service: car.service ?? null, damage: car.damage ?? null, itp: car.itp ?? null, warranty: car.warranty ?? null, whatsapp: !!car.whatsapp, equipment: car.equipment ?? [], history: car.history ?? [] };
    const { error } = await s.from("listings").insert({ make, model, trim, year, price, km, fuel, body, gearbox, hp, color, city, owners, vin: vin ?? null, text, phone, photos: paths, ...extra }); if (error) throw error;
  } catch (e) { if (paths.length) await box.remove(paths).catch(() => {}); return explain(e); }
  mails(); await reload(); return "";
}
export type MyAccount = { verified: boolean; suspended: boolean; reason: string | null; limit: number };
export type Client = { id: string; kind: SellerKind; name: string; phone: string; cui: string | null; created: string; email: string; confirmed: boolean; seen: string | null; admin: boolean; verified: boolean; suspended: boolean; reason: string | null; limit: number; plan: "gratuit" | "abonament" | "comision"; fee: number; commission: number; starts: string | null; ends: string | null; note: string };
export type LogRow = { at: string; action: string; by: string | null };
async function ask<T>(fn: string, args = {}): Promise<T | null> { try { const { data, error } = await sb().rpc(fn, args); return error ? null : (data as T); } catch { return null; } }
export const clients = () => ask<Client[]>("admin_clients");
export const clientLog = (client: string) => ask<LogRow[]>("admin_client_log", { client });
export const saveClient = (client: string, data: object) => done(sb().rpc("admin_save_client", { client, data }));
export const suspendClient = (client: string, suspend: boolean, reason?: string) => done(sb().rpc("admin_suspend_client", { client, suspend, reason: reason ?? null }));
export const withdrawListing = (listing: string, reason: string) => done(sb().rpc("admin_withdraw_listing", { listing, reason })).then(mails);
export const saveProfile = (p: Pick<Profile, "name" | "phone">) => done(sb().from("profiles").update(p).eq("id", state.profile?.id ?? ""));
export async function changePassword(current: string, password: string) {
  try { const { error } = await sb().auth.updateUser({ password, current_password: current }); return error ? explain(error) : ""; } catch (e) { return explain(e); }
}
export const setListing = (listing: string, next: "activ" | "vandut" | "in_asteptare") => done(sb().rpc("set_listing_state", { listing, state: next })).then((e) => (next === "in_asteptare" ? mails(e) : e));
export const review = (listing: string, approve: boolean, reason?: string) => done(sb().rpc("review_listing", { listing, approve, reason: reason ?? null })).then(mails);
export async function removeListing(car: Car) {
  const e = await done(sb().from("listings").delete().eq("id", car.id));
  if (!e) await sb().storage.from("fotografii").remove(car.photos.map((p) => p.split("/fotografii/")[1])).catch(() => {});
  return e;
}
/** Baza limitează câte numere diferite se pot vedea de la aceeași conexiune, de aceea întoarcem și motivul. */
export async function phoneOf(listing: string): Promise<{ tel: string; err: string }> {
  const err = "Telefonul nu a putut fi încărcat. Încearcă din nou.";
  try { const r = await sb().rpc("listing_phone", { listing }); return r.data ? { tel: r.data, err: "" } : { tel: "", err: r.error ? explain(r.error) : err }; } catch { return { tel: "", err }; }
}
