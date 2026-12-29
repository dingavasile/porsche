# Activarea reparațiilor de securitate

Ordinea contează: pasul 3 înainte de pasul 2 ar opri încărcarea anunțurilor pe site.

1. Supabase, SQL Editor: `migrations/20261229100000_securitate_1.sql`. Site-ul publicat merge în continuare.
2. Se publică versiunea nouă și se verifică lista, o mașină și „Arată telefonul”.
3. Supabase, SQL Editor: `migrations/20261229110000_securitate_2.sql` (ascunde seria de șasiu completă).
4. Limita telefoanelor: se cere un număr cu un `cf-connecting-ip` și un `x-forwarded-for` inventate și se verifică în `phone_views` că amprenta rămâne aceeași. Dacă antetul lipsește, toți vizitatorii ar împărți aceeași limită.
5. Supabase, Authentication > Providers > Email: parolă de minimum 10 caractere și parola actuală cerută la schimbare. Apoi se probează schimbarea parolei și resetarea din e-mail, fiindcă la resetare parola veche nu este cunoscută.
6. Supabase, URL Configuration: se scoate `http://localhost:4817/cont`.
7. GitHub, Settings > Advanced Security: Dependabot security updates.

## Protecția anti-robot (când există cont Cloudflare Turnstile)

1. Proprietarul creează un widget Turnstile pentru `auto.dingavasile.ro`.
2. Cheia publică se pune în Vercel ca `NEXT_PUBLIC_TURNSTILE_SITE_KEY` și se publică din nou. Cloudflare se adaugă la furnizori în pagina de confidențialitate.
3. Abia apoi proprietarul pune cheia secretă în Supabase, Authentication > Attack Protection. Pornită mai devreme, ar bloca intrarea în cont.
