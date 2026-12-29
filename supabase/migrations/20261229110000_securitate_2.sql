-- Securitate, pasul 2. Se rulează DUPĂ publicarea codului care citește vin_public; versiunea veche a site-ului nu mai poate încărca anunțurile după ea.
revoke select (vin) on public.listings from anon, authenticated;
