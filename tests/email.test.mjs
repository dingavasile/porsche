// E-mailurile de cont: semnătura, destinatarii și conținutul. Comandă: npm test
import { createHmac, randomBytes } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { outgoing, signed } from "../lib/hook.ts";
const key = randomBytes(32), secret = `v1,whsec_${key.toString("base64")}`, body = '{"a":"ș"}', now = Date.now(), at = String(Math.floor(now / 1000));
const sign = (b, t = at, k = key) => `v1,${createHmac("sha256", k).update(`m1.${t}.${b}`).digest("base64")}`;
const head = (sig, t = at) => new Headers({ "webhook-id": "m1", "webhook-timestamp": t, "webhook-signature": sig });
const mail = (action, data = {}, user = {}) => outgoing({ user: { email: "ana@exemplu.ro", ...user }, email_data: { email_action_type: action, token: "123456", token_hash: "HASH", token_new: "", token_hash_new: "", redirect_to: "https://rau.example/", site_url: "https://rau.example", ...data } });

test("semnătura: doar cea corectă, din ultimele 5 minute", () => {
  assert.ok(signed(secret, head(sign(body)), body, now));
  assert.ok(signed(secret, head(`v1,AAAA ${sign(body)}`), body, now));
  assert.ok(signed(`v1,whsec_${randomBytes(32).toString("base64")}|${secret}`, head(sign(body)), body, now), "secret schimbat");
  assert.ok(!signed(secret, head(sign(body)), body + " ", now), "corp modificat");
  assert.ok(!signed(secret, head(sign(body, at, randomBytes(32))), body, now), "altă cheie");
  assert.ok(!signed(secret, head(sign(body, "1000"), "1000"), body, now), "mesaj vechi");
  assert.ok(!signed(secret, new Headers(), body, now) && !signed(secret, head("v1,"), body, now) && !signed("", head(sign(body, at, Buffer.alloc(0))), body, now));
});
test("linkurile duc la site-ul nostru, cu tipul potrivit", () => {
  for (const [a, type] of [["signup", "email"], ["invite", "invite"], ["magiclink", "magiclink"], ["recovery", "recovery"]]) {
    const [m, ...rest] = mail(a); assert.equal(rest.length, 0); assert.equal(m.to, "ana@exemplu.ro");
    assert.ok(m.html.includes(`https://auto.dingavasile.ro/confirmare?token_hash=HASH&amp;type=${type}"`), a);
    assert.ok(!m.html.includes("rau.example") && !m.html.includes("{{") && !m.html.includes("undefined"), a);
  }
});
test("schimbarea adresei: fiecare adresă primește linkul ei", () => {
  const two = mail("email_change", { token_hash: "NOU", token_hash_new: "VECHI" }, { new_email: "nou@exemplu.ro" });
  assert.deepEqual(two.map((m) => [m.to, /token_hash=(\w+)/.exec(m.html)[1]]), [["ana@exemplu.ro", "VECHI"], ["nou@exemplu.ro", "NOU"]]);
  assert.deepEqual(mail("email_change", {}, { new_email: "nou@exemplu.ro" }).map((m) => m.to), ["nou@exemplu.ro"]);
});
test("alertele: adresa veche află, codul apare, toate tipurile au text", () => {
  assert.equal(mail("email_changed_notification", { old_email: "vechi@exemplu.ro" })[0].to, "vechi@exemplu.ro");
  assert.ok(mail("reauthentication")[0].html.includes("123456"));
  for (const a of ["password_changed", "phone_changed", "identity_linked", "identity_unlinked", "mfa_factor_enrolled", "mfa_factor_unenrolled"]) { const [m] = mail(`${a}_notification`); assert.ok(m.subject && !m.html.includes("{{") && !m.html.includes("undefined"), a); }
});
test("date greșite: nimic de trimis, iar textul străin nu devine HTML", () => {
  assert.deepEqual([mail("altceva"), mail("constructor"), mail("signup", { token_hash: "" }), mail("signup", {}, { email: "" }), outgoing({})], [[], [], [], [], []]);
  assert.ok(!mail("signup", {}, { email: '"<img src=x>"@exemplu.ro' })[0].html.includes("<img src=x>"));
  assert.ok(!mail("signup", { token_hash: '"><a href=x>' })[0].html.includes("<a href=x>"));
});
