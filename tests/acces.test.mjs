// Rulează migrarea într-un Postgres local (PGlite) și încearcă accesul nepermis. Comandă: npm test
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b", ADM = "00000000-0000-4000-8000-0000000000ad";
const file = (u, n = 1) => `${u}/00000000-0000-4000-8000-${String(n).padStart(12, "0")}.jpg`;
let db;
/** Rulează o comandă cu rolul și identitatea date, ca prin API-ul Supabase. */
const as = (uid, sql, params = [], aal = "aal1") => db.transaction(async (t) => {
  await t.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid, aal } : {})]);
  await t.exec(`set local role ${uid ? "authenticated" : "anon"}`);
  return (await t.query(sql, params)).rows;
});
const no = (p, re = /permission denied|row-level security|nepermis|violates/) => assert.rejects(p, re);
const COLS = "make,model,year,price,km,fuel,body,gearbox,hp,color,city,text,phone,photos";
const add = (uid, photo = file(uid), extra = ["", ""]) => as(uid, `insert into listings (${COLS}${extra[0]}) values ('BMW','M3',2021,70000,100,'Benzină','Sedan','Automată',510,'Gri','Arad','${"descriere ".repeat(5)}','0712345678',array[$1]${extra[1]}) returning id`, [photo]).then((r) => r[0].id);
const admin = (sql, p) => as(ADM, sql, p, "aal2");
before(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
    grant usage on schema auth, storage, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, email_confirmed_at timestamptz, last_sign_in_at timestamptz);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
    alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;`);
  for (const m of ["20261226000000_etapa1", "20261226200000_anunt_complet", "20261226220000_clienti", "20261227150000_istoric_pe_ani", "20261227190000_emailuri_anunturi", "20261229100000_securitate_1", "20261229110000_securitate_2"]) await db.exec(readFileSync(new URL(`../supabase/migrations/${m}.sql`, import.meta.url), "utf8"));
  await db.query("insert into auth.users (id, raw_user_meta_data) values ($1,$4),($2,$5),($3,null)", [A, B, ADM, { name: "Ana", phone: "0712345678", is_admin: true }, { name: "Firma B", kind: "juridic", cui: "123" }]);
  await db.query("insert into admins values ($1)", [ADM]);
  for (const u of [A, B]) await as(u, "insert into storage.objects (bucket_id,name) values ('fotografii',$1)", [file(u)]);
});
after(() => db.close());

test("profilul se creează cu contul și e privat", async () => {
  assert.deepEqual((await as(A, "select name, kind from profiles")), [{ name: "Ana", kind: "fizic" }]);
  await no(as(null, "select * from profiles"));
  assert.equal((await admin("select * from profiles")).length, 3);
});
test("nimeni nu își poate da drepturi", async () => {
  await no(as(A, "insert into admins values ($1)", [A])); await no(as(A, "select * from admins"));
  await no(as(A, "update profiles set kind='juridic'"));
  await as(A, "update profiles set name='Hacker' where id=$1", [B]);
  assert.equal((await as(B, "select name from profiles"))[0].name, "Firma B");
});
test("anunțul nou e ascuns și nu poate fi aprobat de vânzător", async () => {
  const id = await add(A);
  assert.equal((await as(null, "select id from listings where id=$1", [id])).length, 0);
  assert.equal((await as(B, "select id from listings where id=$1", [id])).length, 0);
  assert.equal((await as(A, "select id from listings where id=$1", [id])).length, 1);
  await no(add(A, file(A), [",status", ",'activ'"])); await no(add(A, file(A), [",seller_id", `,'${B}'`]));
  await no(as(A, "update listings set status='activ'"));
  await no(as(A, "select set_listing_state($1,'activ')", [id]));
  await no(as(A, "select review_listing($1,true)", [id])); await no(as(null, "select review_listing($1,true)", [id]));
});
test("administratorul are nevoie de codul din telefon", async () => {
  const id = await add(A);
  assert.equal((await as(ADM, "select admin_listed() x"))[0].x, true);
  await no(as(ADM, "select review_listing($1,true)", [id]));
  await admin("select review_listing($1,true)", [id]);
  const [c] = await as(null, "select status, seller_name, seller_kind from listings where id=$1", [id]);
  assert.deepEqual(c, { status: "activ", seller_name: "Ana", seller_kind: "fizic" });
  await no(as(B, "select set_listing_state($1,'vandut')", [id]));
  await as(A, "select set_listing_state($1,'vandut')", [id]); await as(A, "select set_listing_state($1,'activ')", [id]);
});
test("respingerea cere motiv, iar retrimiterea trece iar prin aprobare", async () => {
  const id = await add(A);
  await no(admin("select review_listing($1,false,' ')", [id]), /lipseste_motivul/);
  await admin("select review_listing($1,false,'Poze neclare')", [id]);
  await no(as(A, "select set_listing_state($1,'activ')", [id]));
  await as(A, "select set_listing_state($1,'in_asteptare')", [id]);
  assert.equal((await as(null, "select id from listings where id=$1", [id])).length, 0);
});
test("telefonul nu se poate citi în masă", async () => {
  const id = await add(A), phone = (u) => as(u, "select listing_phone($1) p", [id]).then((r) => r[0].p);
  await no(as(null, "select phone from listings")); await no(as(B, "select * from listings"));
  assert.equal(await phone(null), null); assert.equal(await phone(A), "0712345678");
  await admin("select review_listing($1,true)", [id]); assert.equal(await phone(null), "0712345678");
});
test("fotografiile: doar în dosarul propriu, fără înlocuire după folosire", async () => {
  const up = (u, n) => as(u, "insert into storage.objects (bucket_id,name) values ('fotografii',$1)", [n]);
  await no(up(A, file(B, 9))); await no(up(null, file(A, 9))); await no(up(A, `${A}/x.html`)); await no(up(A, `${A}/../${B}/x.jpg`));
  await no(add(A, file(B)), /fotografie_invalida/); await no(add(A, file(A, 77)), /fotografie_invalida/);
  await as(A, "delete from storage.objects where name=$1", [file(A)]); await as(B, "delete from storage.objects where name=$1", [file(A)]);
  assert.equal((await db.query("select 1 from storage.objects where name=$1", [file(A)])).rows.length, 1);
  await up(A, file(A, 5)); await as(A, "delete from storage.objects where name=$1", [file(A, 5)]);
  assert.equal((await db.query("select 1 from storage.objects where name=$1", [file(A, 5)])).rows.length, 0);
});
test("datele complete: valori permise, TVA doar la firme, dotări curate", async () => {
  const cols = ",first_reg,cc,drive,euro,vat,equipment", vals = ",'2021-03',2993,'Spate','Euro 6',true,array['Scaune încălzite','Head-up display','Scaune încălzite ']";
  const read = async (id) => (await as(null, "select vat, equipment, first_reg from listings where id=$1", [id]))[0];
  const a = await add(A, file(A), [cols, vals]), b = await add(B, file(B), [cols, vals]);
  for (const id of [a, b]) await admin("select review_listing($1,true)", [id]);
  assert.deepEqual(await read(a), { vat: false, equipment: ["Head-up display", "Scaune încălzite"], first_reg: "2021-03" });
  assert.equal((await read(b)).vat, true);
  await no(add(A, file(A), [",drive", ",'6x6'"])); await no(add(A, file(A), [",first_reg", ",'2021-13'"]));
  await no(add(A, file(A), [",equipment", ",array[repeat('x',61)]"]), /dotare_invalida/);
  await no(as(A, "update listings set equipment='{}'"));
  await as(B, "delete from listings where id=$1", [b]);
});
test("istoricul pe ani: curățat, ordonat și limitat", async () => {
  const put = (h, u = A) => as(u, `insert into listings (${COLS},history) values ('BMW','M3',2021,70000,100,'Benzină','Sedan','Automată',510,'Gri','Arad','${"descriere ".repeat(5)}','0712345678',array[$1],$2) returning id, history`, [file(u), JSON.stringify(h)]).then((r) => r[0]);
  const row = { year: 2024, km: 38000, text: "Revizie" };
  const { id, history } = await put([{ ...row, text: " Revizie ", ascuns: "x" }, { year: 2022, text: "Anvelope noi" }]);
  assert.deepEqual(history, [{ year: 2022, km: null, text: "Anvelope noi" }, row]);
  assert.equal((await as(null, "select history from listings where id=$1", [id])).length, 0);
  await admin("select review_listing($1,true)", [id]); assert.equal((await as(null, "select history from listings where id=$1", [id]))[0].history.length, 2);
  await no(as(A, "update listings set history='[]'"));
  for (const bad of [null, {}, "x", [1], [null], [{}], [{ ...row, year: "2024" }], [{ ...row, year: 2024.5 }], [{ ...row, year: 2999 }], [{ ...row, km: -1 }], [{ ...row, km: 2000001 }], [{ ...row, km: "1" }], [{ ...row, text: "  a " }], [{ ...row, text: "x".repeat(161) }], [{ ...row, text: {} }], Array(21).fill(row)]) await no(put(bad), /istoric_invalid/);
  await as(A, "delete from listings where id=$1", [id]);
});
test("clienții: doar administratorul cu cod îi vede și îi modifică", async () => {
  const data = { name: "Firma B SRL", phone: "0711111111", kind: "juridic", cui: "123", verified: true, limit: 12, plan: "abonament", fee: 99, commission: 0, starts: "2026-12-01", ends: "", note: "secret" };
  const calls = [["select admin_clients()", []], ["select admin_client_log($1)", [B]], ["select admin_save_client($1,$2)", [B, data]], ["select admin_suspend_client($1,true,'x')", [B]], ["select admin_withdraw_listing($1,'x')", [B]]];
  for (const [sql, p] of calls) { await no(as(A, sql, p)); await no(as(null, sql, p)); await no(as(ADM, sql, p)); }
  for (const t of ["client_admin", "client_log", "vin_events"]) { await no(as(B, `select * from ${t}`)); await no(admin(`select * from ${t}`)); }
  const id = await add(B); await admin("select review_listing($1,true)", [id]);
  await admin("select admin_save_client($1,$2)", [B, data]);
  const c = (await admin("select admin_clients() x"))[0].x.find((x) => x.id === B); assert.equal(c.note, "secret"); assert.equal(c.limit, 12);
  assert.deepEqual((await as(null, "select seller_name, seller_verified from listings where id=$1", [id]))[0], { seller_name: "Firma B SRL", seller_verified: true });
  const me = (await as(B, "select my_account() x"))[0].x; assert.deepEqual(me, { verified: true, suspended: false, reason: null, limit: 12 });
  await as(B, "update profiles set name='Porsche România' where id=$1", [B]);
  assert.equal((await as(B, "select my_account() x"))[0].x.verified, false);
  assert.equal((await as(null, "select seller_verified from listings where id=$1", [id]))[0].seller_verified, false);
  assert.ok((await admin("select admin_client_log($1) x", [B]))[0].x.length >= 2);
  await admin("select admin_save_client($1,$2)", [B, { ...data, limit: 10 }]); await as(B, "delete from listings where id=$1", [id]);
});
test("suspendarea ascunde anunțurile și e reversibilă", async () => {
  const id = await add(B); await admin("select review_listing($1,true)", [id]);
  const seen = async () => (await as(null, "select id from listings where id=$1", [id])).length;
  await no(admin("select admin_suspend_client($1,true,' ')", [B]), /lipseste_motivul/); await no(admin("select admin_suspend_client($1,true,'x')", [ADM]));
  await admin("select admin_suspend_client($1,true,'Date false')", [B]);
  assert.equal(await seen(), 0); assert.equal((await as(null, "select listing_phone($1) p", [id]))[0].p, null);
  await no(add(B), /cont_suspendat/); await no(as(B, "select set_listing_state($1,'vandut')", [id]), /cont_suspendat/);
  await admin("select admin_suspend_client($1,false)", [B]); assert.equal(await seen(), 1);
  await no(admin("select admin_withdraw_listing($1,'')", [id]), /lipseste_motivul/);
  await admin("select admin_withdraw_listing($1,'Vândută deja')", [id]); assert.equal(await seen(), 0);
  await as(B, "delete from listings where id=$1", [id]);
});
test("seria de șasiu: public doar primele 11 caractere", async () => {
  const vin = "WBS00000000000199", id = await add(A, file(A), [",vin", `,'${vin}'`]), vins = async (u, aal) => (await as(u, "select full_vins() x", [], aal))[0].x;
  await admin("select review_listing($1,true)", [id]);
  assert.equal((await as(null, "select vin_public v from listings where id=$1", [id]))[0].v, "WBS00000000******");
  for (const u of [null, A, B]) { await no(as(u, "select vin from listings")); await no(as(u, "select id from listings where vin like 'W%'")); }
  await no(as(null, "select full_vins()")); await no(as(A, "select * from vin_events"));
  assert.equal((await vins(A))[id], vin); assert.deepEqual(await vins(B), {}); assert.deepEqual(await vins(ADM), {}, "fără codul din telefon"); assert.equal((await vins(ADM, "aal2"))[id], vin);
  await as(A, "delete from listings where id=$1", [id]);
});
test("telefoanele: cel mult 30 pe oră și 100 pe zi de la aceeași conexiune", async () => {
  const src = await add(B); await admin("select review_listing($1,true)", [src]);
  const cols = (await db.query("select string_agg(quote_ident(column_name), ',') c from information_schema.columns where table_schema='public' and table_name='listings' and column_name not in ('id','vin_public')")).rows[0].c;
  await db.exec(`alter table listings disable trigger user; insert into listings (${cols}) select ${cols} from listings, generate_series(1,130) where id='${src}'; alter table listings enable trigger user`);
  const ids = (await db.query("select id from listings where seller_id=$1 and status='activ'", [B])).rows.map((x) => x.id);
  const see = (h, id, u = null) => db.transaction(async (t) => { await t.query("select set_config('request.headers',$1,true), set_config('request.jwt.claims',$2,true)", [JSON.stringify(h), JSON.stringify(u ? { sub: u, aal: "aal1" } : {})]); await t.exec(`set local role ${u ? "authenticated" : "anon"}`); return (await t.query("select listing_phone($1) p", [id])).rows[0].p; });
  const one = { "cf-connecting-ip": "203.0.113.7" };
  for (const id of ids.slice(0, 30)) assert.equal(await see(one, id), "0712345678");
  await no(see(one, ids[30]), /limita_telefoane/); await no(see({ ...one, "x-forwarded-for": "198.51.100.1" }, ids[30]), /limita_telefoane/); await no(see(one, ids[30], A), /limita_telefoane/);
  assert.equal(await see(one, ids[0]), "0712345678", "un număr deja văzut rămâne vizibil"); assert.equal(await see(one, ids[30], B), "0712345678", "vânzătorul nu e limitat");
  assert.equal(await see({ "cf-connecting-ip": "203.0.113.8" }, ids[30]), "0712345678");
  for (const id of ids.slice(0, 30)) await see({ "cf-connecting-ip": "2001:db8:1:2::1" }, id);
  await no(see({ "cf-connecting-ip": "2001:db8:1:2:ffff::9" }, ids[30]), /limita_telefoane/); await see({ "cf-connecting-ip": "2001:db8:1:3::1" }, ids[30]);
  for (let k = 1; k < 4; k++) { await db.exec("update phone_views set at = at - interval '61 minutes'"); for (const id of ids.slice(30 * k, Math.min(30 * k + 30, 100))) await see(one, id); }
  await db.exec("update phone_views set at = at - interval '61 minutes'"); await no(see(one, ids[100]), /limita_telefoane/);
  await db.exec("update phone_views set at = at - interval '1 day'"); assert.equal(await see(one, ids[100]), "0712345678");
  assert.equal((await db.query("select count(*)::int n from phone_views where who like '%203%.%' or who !~ '^[0-9a-f]{64}$'")).rows[0].n, 0, "fără adrese IP");
  for (const u of [null, A]) for (const t of ["phone_views", "phone_salt", "listing_sends"]) await no(as(u, `select * from ${t}`));
  await no(as(null, "select visitor()")); await db.query("delete from listings where seller_id=$1", [B]);
});
test("ștergerea și limita de anunțuri", async () => {
  const id = await add(B); await as(A, "delete from listings where id=$1", [id]);
  assert.equal((await as(B, "select id from listings where id=$1", [id])).length, 1);
  await no(as(null, "delete from listings")); await as(B, "delete from listings where id=$1", [id]);
  for (let i = 0; i < 10; i++) await add(B);
  await no(add(B), /limita_anunturi/); await db.exec("delete from listings; delete from listing_sends; delete from mail_queue");
  for (let i = 0; i < 20; i++) await as(B, "delete from listings where id=$1", [await add(B)]);
  await no(add(B), /limita_zilnica/); await add(A);
  assert.deepEqual((await db.query("select kind, count(*)::int n from mail_queue where user_id in ($1,$2) and listing_id not in (select id from listings) group by 1 order by 1", [B, ADM])).rows, [{ kind: "administrator", n: 5 }, { kind: "primit", n: 5 }], "un cont nu consumă e-mailurile zilei");
  await db.exec("update listing_sends set at = at - interval '1 day'"); await add(B);
});

test("e-mailurile: coada e închisă, iar mesajele urmează starea anunțului", async () => {
  const KEY = "cheie-de-test", claim = async (k = KEY) => (await as(null, "select mail_claim($1) m", [k]))[0].m;
  await no(claim()); await db.query("insert into mail_key (hash) values (encode(sha256(convert_to($1,'UTF8')),'hex'))", [KEY]);
  await no(claim("alta")); await no(as(A, "select mail_claim($1)", [KEY])); await no(as(null, "select mail_sent('alta',$1)", [A]));
  for (const u of [null, A]) { await no(as(u, "select * from mail_queue")); await no(as(u, "select * from mail_key")); await no(as(u, "select mail_key_ok('x')")); }
  await no(as(A, "insert into mail_queue (listing_id,user_id,kind) values ($1,$1,'aprobat')", [A]));
  await db.exec("delete from mail_queue; delete from listings"); await db.query("update auth.users set email = left(id::text, 8) || right(id::text, 2) || '@t.test'");
  const mail = async () => (await claim()).map((m) => `${m.kind}:${m.email.slice(8, 10)}`).sort();
  const id = await add(A); await db.query("update listings set status = status where id=$1", [id]);
  assert.deepEqual(await mail(), ["administrator:ad", "primit:0a"]); assert.deepEqual(await mail(), [], "nu se iau de două ori");
  await admin("select review_listing($1,false,'Poze neclare')", [id]);
  const [r] = await claim(); assert.equal(r.kind, "respins"); assert.equal(r.reason, "Poze neclare"); assert.equal(r.name, "BMW M3");
  await as(null, "select mail_sent($1,$2)", [KEY, r.id]);
  await as(A, "select set_listing_state($1,'in_asteptare')", [id]); await admin("select review_listing($1,true)", [id]);
  assert.deepEqual(await mail(), ["aprobat:0a"], "mesajele depășite nu mai pleacă");
  await as(A, "select set_listing_state($1,'vandut')", [id]); await as(A, "select set_listing_state($1,'activ')", [id]); assert.deepEqual(await mail(), []);
  const two = await add(A); await admin("select review_listing($1,false,'x')", [two]); await as(A, "select set_listing_state($1,'in_asteptare')", [two]);
  assert.deepEqual(await mail(), ["administrator:ad", "primit:0a"], "retrimiterea nu învie mesajele vechi"); await as(A, "delete from listings where id=$1", [two]);
  await admin("select admin_withdraw_listing($1,'Duplicat')", [id]); assert.deepEqual(await mail(), ["retras:0a"]);
  await db.exec("update mail_queue set claimed_at = now() - interval '11 minutes'");
  assert.deepEqual(await mail(), ["retras:0a"], "se reia doar ce nu a plecat și e actual");
  await db.exec("insert into mail_queue (listing_id,user_id,kind) select l.id, l.seller_id, 'retras' from listings l, generate_series(1,80)");
  let n = 0; for (let i = 0; i < 8; i++) n += (await claim()).length;
  assert.ok(n <= 60 && (await db.query("select count(*)::int n from mail_queue where claimed_at > now() - interval '1 day'")).rows[0].n <= 60, "limita zilnică");
});
