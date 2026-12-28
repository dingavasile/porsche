// Generează șabloanele de rezervă din Supabase și exemplele. Comandă: node supabase/email/build.mjs
// acum/     = e-mailurile de cont cu linkul standard Supabase; se folosesc doar cât timp „Send Email Hook” este oprit
// anunturi/ = exemple pentru mesajele despre anunțuri, cu date inventate
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { ACCOUNT, accountHtml, LISTING, listingMail } from "../../lib/mail.ts";
const NOW_IMG = "https://bxtynlcctldiqjlwvkuo.supabase.co/storage/v1/object/public/email";
const VARS = { email: "{{ .Email }}", newEmail: "{{ .NewEmail }}", oldEmail: "{{ .OldEmail }}", code: "{{ .Token }}", phone: "{{ .Phone }}", oldPhone: "{{ .OldPhone }}", provider: "{{ .Provider }}" };
const SAMPLE = { id: "exemplu", name: "BMW M4 Competition", spec: "2022, 27.900 km, benzină", photo: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=1200&h=720&q=75&auto=format&fit=crop", reason: "Fotografiile sunt neclare. Adaugă cel puțin patru, făcute ziua.", seller: "Ana Popescu", city: "Cluj-Napoca" };
const put = (dir, files) => { const d = new URL(`./${dir}/`, import.meta.url); mkdirSync(d, { recursive: true }); for (const f of readdirSync(d)) if (f.endsWith(".html") && !(f.slice(0, -5) in files)) unlinkSync(new URL(f, d)); for (const [k, v] of Object.entries(files)) writeFileSync(new URL(`${k}.html`, d), v); };
put("acum", Object.fromEntries(Object.keys(ACCOUNT).map((k) => [k, accountHtml(k, VARS, "{{ .ConfirmationURL }}", "{{ .SiteURL }}", NOW_IMG).html])));
put("anunturi", Object.fromEntries(Object.keys(LISTING).map((k) => [k, listingMail(k, SAMPLE, NOW_IMG).html])));
