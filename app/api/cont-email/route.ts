import { outgoing, signed } from "@/lib/hook";
import { sendMail } from "@/lib/resend";
/** Supabase cheamă ruta la fiecare e-mail de cont („Send Email Hook”). Fără semnătură validă nu se trimite nimic. */
export const dynamic = "force-dynamic";
const reply = (status: number, message?: string) => Response.json(message ? { error: { http_code: status, message } } : {}, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const secret = process.env.SEND_EMAIL_HOOK_SECRET;
  if (!secret || !process.env.RESEND_API_KEY) return reply(500, "Trimiterea e-mailurilor nu este configurată.");
  if (+(req.headers.get("content-length") ?? 0) > 65536) return reply(413, "Mesaj prea mare.");
  const body = await req.text();
  if (!signed(secret, req.headers, body)) return reply(401, "Semnătură nevalidă.");
  let mails: ReturnType<typeof outgoing> = [];
  try { mails = outgoing(JSON.parse(body)); } catch { /* rămâne lista goală */ }
  if (!mails.length) { console.error("e-mail de cont: tip necunoscut sau date lipsă"); return reply(400, "Mesajul nu a putut fi pregătit."); }
  // Supabase așteaptă cel mult 5 secunde. Nu scriem în jurnal adrese sau coduri.
  const id = req.headers.get("webhook-id"), res = await Promise.all(mails.map((m, i) => sendMail(m, `cont-${id}-${i}`, 4000)));
  const bad = res.filter((s) => s < 200 || s >= 300);
  if (bad.length) { console.error("e-mail de cont: Resend", bad.join()); return reply(500, "E-mailul nu a putut fi trimis. Încearcă din nou peste câteva minute."); }
  return reply(200);
}
