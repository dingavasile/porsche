# E-mailurile de cont

Design comun, cu iconițe și casetă verde: `design.mjs`. Toate mesajele se generează cu `node supabase/email/build.mjs`; subiectele celor 13 e-mailuri de cont sunt în același fișier. Numele site-ului și datele firmei vin din `lib/site.ts`; după orice schimbare se generează din nou și se copiază în Supabase.

- `acum/`: linkul standard Supabase și iconițele din folderul public `email` (Supabase Storage). Acestea sunt puse în proiectul „auto” din 27.12.2026.
- `final/`: butoane către `/confirmare` și iconițe de pe site. Se pun **după** publicarea versiunii care conține pagina și `public/email`.
- `anunturi/`: exemple cu date inventate pentru cele 5 mesaje despre anunțuri, cu fotografia mașinii (`anunturi.mjs`). **Trimiterea lor nu este construită încă.**
- Iconițele PNG se desenează cu `node supabase/email/iconite.mjs` în `public/email`. O iconiță nouă se încarcă și în folderul `email` din Supabase, cât timp folosim `acum/`.

1. Resend: cont nou, domeniu `mail.dingavasile.ro`, regiunea Ireland (eu-west-1), urmărirea linkurilor oprită.
2. Cloudflare: înregistrările DNS afișate de Resend, fără proxy. Se așteaptă starea „Verified”.
3. Supabase, Authentication > Email > SMTP Settings: `smtp.resend.com`, port `465`, utilizator `resend`, parola este cheia API din Resend. Cheia o introduce proprietarul; nu se pune în cod.
   Expeditor: `cont@mail.dingavasile.ro`, nume `Demo`.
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
