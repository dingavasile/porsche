import { num } from "@/lib/format";
import { LISTING, listingMail } from "@/lib/mail";
import { OPERATOR, SITE } from "@/lib/site";
/** Golește coada de e-mailuri din bază. Nu primește nimic de la apelant: destinatarii și textele vin doar din bază. */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
type Row = { id: string; kind: keyof typeof LISTING; email: string; listing: string; name: string; year: number; km: number; fuel: string; photo: string; reason: string | null; seller: string; city: string };
const BASE = process.env.NEXT_PUBLIC_SUPABASE_URL, ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, KEY = process.env.MAIL_QUEUE_KEY, RESEND = process.env.RESEND_API_KEY;
const FROM = `${SITE.name} <cont@mail.dingavasile.ro>`;
const post = (url: string, headers: Record<string, string>, body: object) => fetch(url, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
const rpc = (fn: string, args: object) => post(`${BASE}/rest/v1/rpc/${fn}`, { apikey: ANON! }, { key: KEY, ...args });
const none = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST() {
  if (!BASE || !ANON || !KEY || !RESEND) return none();
  try {
    const r = await rpc("mail_claim", {}); if (!r.ok) { console.error("mail_claim", r.status); return none(); }
    for (const m of (await r.json()) as Row[]) {
      const { subject, html } = listingMail(m.kind, { id: m.listing, name: m.name, spec: `${m.year}, ${num(m.km)} km, ${m.fuel.toLowerCase()}`, photo: `${BASE}/storage/v1/object/public/fotografii/${m.photo}`, reason: m.reason, seller: m.seller, city: m.city });
      // Cheia de idempotență oprește dublurile dacă Resend a primit mesajul, dar noi nu am apucat să notăm asta.
      const s = await post(`${process.env.RESEND_BASE_URL || "https://api.resend.com"}/emails`, { Authorization: `Bearer ${RESEND}`, "Idempotency-Key": m.id }, { from: FROM, to: m.email, reply_to: OPERATOR.email, subject, html }).catch(() => null);
      if (s?.ok) await rpc("mail_sent", { mail: m.id });
      else { console.error("resend", s?.status ?? "fără răspuns"); if (!s || s.status !== 422) break; }
    }
  } catch { console.error("e-mail: coada nu răspunde"); }
  return none();
}
/** Pentru programarea zilnică din vercel.json, care reia mesajele rămase. */
export const GET = POST;
