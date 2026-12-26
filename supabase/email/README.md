# E-mailurile de cont

Textele de aici se copiază în Supabase. Proiectele create după 3 iunie 2026 pe planul gratuit le pot modifica doar după conectarea unui SMTP propriu.
**Ordinea contează:** publică întâi versiunea site-ului care conține pagina `/confirmare`, apoi schimbă șabloanele.

1. Resend: cont nou, domeniu `mail.dingavasile.ro`, regiunea Ireland (eu-west-1), urmărirea linkurilor oprită.
2. Cloudflare: înregistrările DNS afișate de Resend, fără proxy. Se așteaptă starea „Verified”.
3. Supabase, Authentication > Email > SMTP Settings: `smtp.resend.com`, port `465`, utilizator `resend`, parola este cheia API din Resend. Cheia o introduce proprietarul; nu se pune în cod.
   Expeditor: `cont@mail.dingavasile.ro`, nume `Dinga Auto`.
4. Supabase, Email Templates:

| Șablon | Subiect | Fișier |
| --- | --- | --- |
| Confirm sign up | Confirmă adresa de e-mail | confirmare-cont.html |
| Reset password | Alege o parolă nouă | resetare-parola.html |
| Password changed (notificare, se activează separat) | Parola a fost schimbată | parola-schimbata.html |

5. Test cu o adresă din afara organizației Supabase: cont nou, confirmare, resetare.

Limite: 30 de mesaje pe oră în Supabase (Authentication > Rate Limits), 100 pe zi și 3.000 pe lună pe planul gratuit Resend.
