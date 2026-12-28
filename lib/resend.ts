// Trimiterea prin Resend. Doar pentru server.
import { OPERATOR, SITE } from "./site.ts";
/** Cheia de idempotență oprește dublurile dacă Resend a primit mesajul, dar noi nu am aflat. Răspunde cu starea HTTP sau 0. */
export async function sendMail(m: { to: string; subject: string; html: string }, key: string, wait = 8000): Promise<number> {
  try {
    const r = await fetch(`${process.env.RESEND_BASE_URL || "https://api.resend.com"}/emails`, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(wait), headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Idempotency-Key": key }, body: JSON.stringify({ from: `${SITE.name} <cont@mail.dingavasile.ro>`, to: m.to, reply_to: OPERATOR.email, subject: m.subject, html: m.html }) });
    return r.status;
  } catch { return 0; }
}
