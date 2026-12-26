-- Anunț complet: date tehnice, dotări și starea declarată de vânzător.
-- Doar adaugă coloane opționale; anunțurile existente rămân valabile.
alter table public.listings
  add column first_reg text check (first_reg ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
  add column cc int check (cc between 50 and 10000),
  add column drive text check (drive in ('Față', 'Spate', '4x4')),
  add column euro text check (euro in ('Non-euro', 'Euro 1', 'Euro 2', 'Euro 3', 'Euro 4', 'Euro 5', 'Euro 6')),
  add column vat boolean not null default false,
  add column service text check (service in ('Complet', 'Parțial', 'Lipsește')),
  add column damage text check (damage in ('Fără daune', 'Daune reparate', 'Avariată')),
  add column itp text check (itp ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  add column warranty text check (warranty ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  add column whatsapp boolean not null default false,
  add column equipment text[] not null default '{}' check (cardinality(equipment) <= 80);
alter table public.listings drop constraint listings_photos_check;
alter table public.listings add constraint listings_photos_check check (cardinality(photos) between 1 and 20);

-- Regulă separată, ca listing_guard să rămână neschimbat. Rulează după el (ordine alfabetică).
create function public.listing_extra() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.equipment) x where x is null or char_length(btrim(x)) not between 2 and 60) then raise exception 'dotare_invalida'; end if;
  new.equipment := array(select distinct btrim(x) from unnest(new.equipment) x order by 1);
  -- TVA deductibil are sens doar la firme.
  new.vat := new.vat and exists (select 1 from public.profiles p where p.id = auth.uid() and p.kind = 'juridic');
  return new;
end $$;
revoke all on function public.listing_extra() from public, anon, authenticated;
create trigger listing_guard_extra before insert on public.listings for each row execute function public.listing_extra();

grant select (first_reg, cc, drive, euro, vat, service, damage, itp, warranty, whatsapp, equipment) on public.listings to anon, authenticated;
grant insert (first_reg, cc, drive, euro, vat, service, damage, itp, warranty, whatsapp, equipment) on public.listings to authenticated;
