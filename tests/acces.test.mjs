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
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
    alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;`);
  for (const m of ["20261226000000_etapa1", "20261226200000_anunt_complet"]) await db.exec(readFileSync(new URL(`../supabase/migrations/${m}.sql`, import.meta.url), "utf8"));
  await db.query("insert into auth.users values ($1,$4),($2,$5),($3,null)", [A, B, ADM, { name: "Ana", phone: "0712345678", is_admin: true }, { name: "Firma B", kind: "juridic", cui: "123" }]);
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
test("ștergerea și limita de anunțuri", async () => {
  const id = await add(B); await as(A, "delete from listings where id=$1", [id]);
  assert.equal((await as(B, "select id from listings where id=$1", [id])).length, 1);
  await no(as(null, "delete from listings")); await as(B, "delete from listings where id=$1", [id]);
  for (let i = 0; i < 10; i++) await add(B);
  await no(add(B), /limita_anunturi/);
});
