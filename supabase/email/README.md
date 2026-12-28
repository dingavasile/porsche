# E-mailurile de cont

Trimiterea se face din site, direct prin Resend: Supabase cheamă `/api/cont-email` („Send Email Hook”), ruta verifică semnătura, alege textul din `lib/mail.ts` și trimite. Codul: `lib/hook.ts`, `lib/resend.ts`. Cât timp hook-ul este oprit, Supabase trimite singur, cu șabloanele din `acum/`.

Pornire, **după** publicarea versiunii cu `/api/cont-email`, `/confirmare` și `public/email`:

1. Proprietarul pune în Vercel `RESEND_API_KEY` (cheie doar cu drept de trimitere pentru `mail.dingavasile.ro`).
2. Supabase, Authentication > Auth Hooks > Send Email, tip HTTPS, adresa `https://auto.dingavasile.ro/api/cont-email`. Proprietarul generează secretul și îl pune în Vercel ca `SEND_EMAIL_HOOK_SECRET`, cu tot cu `v1,whsec_`.
3. Publicare din nou și abia apoi se activează hook-ul; altfel, conturile noi și resetările de parolă dau eroare.
4. Probă: resetare de parolă și cont nou. Dacă ceva nu merge, se oprește hook-ul și Supabase trimite iar singur.

Alertele de securitate pleacă doar dacă sunt activate separat în Supabase.

## Rezerva din Supabase

Design comun, cu iconițe și casetă verde: `lib/mail.ts`. Toate mesajele se generează cu `node supabase/email/build.mjs`; subiectele celor 13 e-mailuri de cont sunt în același fișier. Numele site-ului și datele firmei vin din `lib/site.ts`; după orice schimbare se generează din nou și se copiază în Supabase.

- `acum/`: linkul standard Supabase și iconițele din folderul public `email` (Supabase Storage). Sunt puse în proiectul „auto”, cu numele Strada 9, din 28.12.2026.
- `anunturi/`: exemple cu date inventate pentru cele 5 mesaje despre anunțuri, cu fotografia mașinii (textele sunt în `lib/mail.ts`).
- Iconițele PNG se desenează cu `node supabase/email/iconite.mjs` în `public/email`. O iconiță nouă se încarcă și în folderul `email` din Supabase, cât timp folosim `acum/`.

1. Resend: cont nou, domeniu `mail.dingavasile.ro`, regiunea Ireland (eu-west-1), urmărirea linkurilor oprită.
2. Cloudflare: înregistrările DNS afișate de Resend, fără proxy. Se așteaptă starea „Verified”.
3. Supabase, Authentication > Email > SMTP Settings: `smtp.resend.com`, port `465`, utilizator `resend`, parola este cheia API din Resend. Cheia o introduce proprietarul; nu se pune în cod.
   Expeditor: `cont@mail.dingavasile.ro`, nume `Strada 9`.
4. Supabase, Email Templates (numele fișierului este adresa șablonului din panou):

| Fișier | Când pleacă |
| --- | --- |
| confirm-sign-up | cont nou |
| invite-user | invitație trimisă din Supabase |
| magic-link-or-otp | intrare fără parolă (nefolosit de site) |
| change-email-address | schimbarea adresei (nefolosit de site) |
| reset-password | parolă uitată |
| reauthentication | cod de verificare (nefolosit de site) |
| password-changed, email-address-changed, phone-number-changed, sign-in-method-linked, sign-in-method-removed, mfa-method-added, mfa-method-removed | alerte de securitate; fiecare se activează separat |

5. Test cu o adresă din afara organizației Supabase: cont nou, confirmare, resetare.

Limite: 30 de mesaje pe oră în Supabase (Authentication > Rate Limits), 100 pe zi și 3.000 pe lună pe planul gratuit Resend.

## E-mailurile despre anunțuri

Baza pune un mesaj în `mail_queue` la fiecare schimbare de stare a unui anunț. După acțiune, site-ul cheamă `/api/email`, care ia mesajele cu `mail_claim` și le trimite prin Resend. Vercel mai cheamă ruta o dată pe zi (`vercel.json`), pentru ce a rămas. Limite: 60 pe zi, 5 încercări, 2 zile; un mesaj depășit de o stare nouă nu mai pleacă.

Pornire, după publicare (`public/email` trebuie să fie deja pe site):

1. Migrarea `20261227190000_emailuri_anunturi.sql` (rulată în „auto” pe 28.12.2026).
2. Proprietarul creează în Resend o cheie nouă, doar cu drept de trimitere pentru `mail.dingavasile.ro`, și o pune în Vercel ca `RESEND_API_KEY`.
3. Proprietarul generează un text aleator lung (`openssl rand -hex 32`) și îl pune în Vercel ca `MAIL_QUEUE_KEY`. Amprenta lui (`printf %s "TEXTUL" | shasum -a 256`) se scrie în bază: `insert into public.mail_key (hash) values ('AMPRENTA');`
4. Publicare din nou, apoi un anunț de probă. Fără aceste chei, site-ul merge normal, dar mesajele nu pleacă.
