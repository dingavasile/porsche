// „Send Email Hook”: Supabase predă aici fiecare e-mail de cont, semnat. Doar pentru server.
import { createHmac, timingSafeEqual } from "node:crypto";
import { type AccountKind, accountMail } from "./mail.ts";

type Payload = { user?: { email?: string; new_email?: string; phone?: string }; email_data?: Partial<Record<"token" | "token_hash" | "token_new" | "token_hash_new" | "email_action_type" | "old_email" | "old_phone" | "provider", string>> };
export type Outgoing = { to: string; subject: string; html: string };

/** Semnătura Standard Webhooks: HMAC-SHA256 peste „id.timp.corp”, valabilă 5 minute. secret: „v1,whsec_…”, mai multe despărțite prin „|”. */
export function signed(secret: string, h: Headers, body: string, now = Date.now()): boolean {
  const id = h.get("webhook-id"), at = h.get("webhook-timestamp"), sent = h.get("webhook-signature");
  if (!id || !at || !sent || !/^\d+$/.test(at) || Math.abs(now / 1000 - +at) > 300) return false;
  const keys = secret.split("|").map((s) => Buffer.from(s.trim().replace(/^v1,/, "").replace(/^whsec_/, ""), "base64")).filter((k) => k.length >= 16);
  const given = sent.split(" ").filter((s) => s.startsWith("v1,")).map((s) => Buffer.from(s.slice(3), "base64"));
  return keys.some((k) => { const good = createHmac("sha256", k).update(`${id}.${at}.${body}`).digest(); return given.some((g) => g.length === good.length && timingSafeEqual(g, good)); });
}

const KIND: Record<string, AccountKind> = {
  signup: "confirm-sign-up", invite: "invite-user", magiclink: "magic-link-or-otp", email: "magic-link-or-otp", recovery: "reset-password", email_change: "change-email-address", reauthentication: "reauthentication",
  password_changed_notification: "password-changed", email_changed_notification: "email-address-changed", phone_changed_notification: "phone-number-changed",
  identity_linked_notification: "sign-in-method-linked", identity_unlinked_notification: "sign-in-method-removed", mfa_factor_enrolled_notification: "mfa-method-added", mfa_factor_unenrolled_notification: "mfa-method-removed",
};
/** Ce trebuie trimis și cui; listă goală dacă mesajul nu este cunoscut sau îi lipsesc date. */
export function outgoing(p: Payload): Outgoing[] {
  const u = p.user ?? {}, d = p.email_data ?? {}, action = d.email_action_type ?? "", kind = Object.hasOwn(KIND, action) ? KIND[action] : undefined;
  if (!kind) return [];
  const info = { email: u.email, newEmail: u.new_email, oldEmail: d.old_email, code: d.token, phone: u.phone, oldPhone: d.old_phone, provider: d.provider };
  const mail = (to?: string, hash?: string): Outgoing[] => (to ? [{ to, ...accountMail(kind, info, hash) }] : []);
  if (kind === "change-email-address") {
    // Numele sunt inversate la Supabase: token_hash_new este pentru adresa actuală, token_hash pentru cea nouă.
    if (!d.token_hash || !u.new_email) return [];
    return [...(d.token_hash_new ? mail(u.email, d.token_hash_new) : []), ...mail(u.new_email, d.token_hash)];
  }
  if (kind === "email-address-changed") return mail(d.old_email); // adresa veche află de schimbare
  if (kind === "reauthentication") return d.token ? mail(u.email) : [];
  if (["signup", "invite", "magiclink", "email", "recovery"].includes(action)) return d.token_hash ? mail(u.email, d.token_hash) : [];
  return mail(u.email);
}
