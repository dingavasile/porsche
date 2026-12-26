-- Etapa 1: conturi, anunțuri, fotografii, aprobare.
-- Browserul vorbește direct cu baza de date, deci TOATE regulile de acces stau aici.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  kind text not null default 'fizic' check (kind in ('fizic', 'juridic')),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null default '' check (char_length(phone) <= 20),
  cui text check (char_length(cui) <= 12),
  created_at timestamptz not null default now()
);

-- Administratorii se adaugă doar din panoul Supabase. Tabela nu e accesibilă din site.
create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  seller_name text not null, seller_kind text not null,
  make text not null check (char_length(make) between 1 and 40),
  model text not null check (char_length(model) between 1 and 60),
  trim text not null default '' check (char_length(trim) <= 60),
  year int not null check (year between 1900 and 2100),
  price int not null check (price between 500 and 20000000),
  km int not null check (km between 0 and 2000000),
  fuel text not null check (fuel in ('Benzină', 'Diesel', 'Hibrid', 'Electric')),
  body text not null check (body in ('Coupe', 'Cabrio', 'Sedan', 'Break', 'SUV')),
  gearbox text not null check (gearbox in ('Automată', 'Manuală')),
  hp int not null check (hp between 1 and 3000),
  color text not null check (char_length(color) between 1 and 60),
  city text not null check (char_length(city) between 1 and 60),
  owners int check (owners between 1 and 50),
  vin text check (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  text text not null check (char_length(text) between 30 and 5000),
  phone text not null check (phone ~ '^(\+40|0040|0)[0-9]{9}$'),
  photos text[] not null check (cardinality(photos) between 1 and 8),
  status text not null default 'in_asteptare' check (status in ('in_asteptare', 'activ', 'respins', 'vandut')),
  reject_reason text check (char_length(reject_reason) <= 500),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create index on public.listings (status, published_at desc);
create index on public.listings (seller_id);

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.listings enable row level security;

-- Este în lista de administratori (folosit doar ca site-ul să ceară codul din telefon).
create function public.admin_listed() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;
-- Drepturi de administrator: în listă ȘI autentificat cu al doilea factor.
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' and exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- Profilul se creează odată cu contul. Datele din formular nu pot da drepturi.
create function public.on_user_created() returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'); n text := left(btrim(coalesce(m ->> 'name', '')), 80);
begin
  insert into public.profiles (id, kind, name, phone, cui) values (
    new.id, case when m ->> 'kind' = 'juridic' then 'juridic' else 'fizic' end,
    case when char_length(n) >= 2 then n else 'Vânzător' end,
    left(coalesce(m ->> 'phone', ''), 20), nullif(left(coalesce(m ->> 'cui', ''), 12), ''));
  return new;
end $$;
create trigger on_user_created after insert on auth.users for each row execute function public.on_user_created();

-- Vânzătorul, starea și numele nu se iau niciodată din ce trimite browserul.
create function public.listing_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.profiles; f text;
begin
  select * into p from public.profiles where id = auth.uid();
  if not found then raise exception 'fara_cont'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p.id::text, 0));
  if (select count(*) from public.listings where seller_id = p.id and status in ('in_asteptare', 'activ')) >= 10 then raise exception 'limita_anunturi'; end if;
  if (select count(*) from public.listings where seller_id = p.id and created_at > now() - interval '1 day') >= 20 then raise exception 'limita_anunturi'; end if;
  foreach f in array new.photos loop
    if f is null or split_part(f, '/', 1) <> p.id::text or not exists (select 1 from storage.objects o where o.bucket_id = 'fotografii' and o.name = f)
      then raise exception 'fotografie_invalida'; end if;
  end loop;
  new.id := gen_random_uuid(); new.seller_id := p.id; new.seller_name := p.name; new.seller_kind := p.kind;
  new.status := 'in_asteptare'; new.reject_reason := null; new.created_at := now(); new.published_at := null;
  return new;
end $$;
create trigger listing_guard before insert on public.listings for each row execute function public.listing_guard();

-- Vânzătorul: vândut, repus la vânzare, retrimis la aprobare. Nu își poate aproba singur anunțul.
create function public.set_listing_state(listing uuid, state text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.listings set status = state, reject_reason = null
   where id = listing and seller_id = auth.uid()
     and (status, state) in (('activ', 'vandut'), ('vandut', 'activ'), ('respins', 'in_asteptare'));
  if not found then raise exception 'nepermis'; end if;
end $$;

create function public.review_listing(listing uuid, approve boolean, reason text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  if approve is null or (not approve and coalesce(btrim(reason), '') = '') then raise exception 'lipseste_motivul'; end if;
  update public.listings set status = case when approve then 'activ' else 'respins' end,
    reject_reason = case when approve then null else btrim(reason) end, published_at = case when approve then now() end
   where id = listing and status = 'in_asteptare';
  if not found then raise exception 'nepermis'; end if;
end $$;

-- Telefonul nu iese în listări; se cere pentru câte un anunț.
create function public.listing_phone(listing uuid) returns text language sql stable security definer set search_path = '' as $$
  select phone from public.listings where id = listing and (status = 'activ' or seller_id = auth.uid() or public.is_admin())
$$;

create policy "profil propriu sau admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "editare profil propriu" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "anunturi publice" on public.listings for select to anon, authenticated using (status in ('activ', 'vandut') or seller_id = (select auth.uid()) or (select public.is_admin()));
create policy "adaugare anunt" on public.listings for insert to authenticated with check (seller_id = (select auth.uid()));
create policy "stergere anunt propriu" on public.listings for delete to authenticated using (seller_id = (select auth.uid()));

revoke all on public.profiles, public.admins, public.listings from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, phone) on public.profiles to authenticated;
grant select (id, seller_id, seller_name, seller_kind, make, model, trim, year, price, km, fuel, body, gearbox, hp, color, city, owners, vin, text, photos, status, reject_reason, created_at, published_at) on public.listings to anon, authenticated;
grant insert (make, model, trim, year, price, km, fuel, body, gearbox, hp, color, city, owners, vin, text, phone, photos) on public.listings to authenticated;
grant delete on public.listings to authenticated;

revoke all on function public.admin_listed(), public.is_admin(), public.on_user_created(), public.listing_guard(), public.set_listing_state(uuid, text), public.review_listing(uuid, boolean, text), public.listing_phone(uuid) from public, anon, authenticated;
grant execute on function public.is_admin(), public.listing_phone(uuid) to anon, authenticated;
grant execute on function public.admin_listed(), public.set_listing_state(uuid, text), public.review_listing(uuid, boolean, text) to authenticated;

-- Fotografii: fiecare încarcă doar în dosarul lui, JPEG, maximum 3 MB, maximum 200 de fișiere.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotografii', 'fotografii', true, 3145728, array['image/jpeg']);
create function public.photo_room() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 200 from storage.objects where bucket_id = 'fotografii' and split_part(name, '/', 1) = auth.uid()::text
$$;
-- O poză dintr-un anunț nu poate fi ștearsă și înlocuită după aprobare.
create function public.photo_used(path text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.listings where seller_id = auth.uid() and path = any (photos))
$$;
revoke all on function public.photo_room(), public.photo_used(text) from public, anon, authenticated;
grant execute on function public.photo_room(), public.photo_used(text) to authenticated;
create policy "fotografii: incarcare" on storage.objects for insert to authenticated with check (
  bucket_id = 'fotografii' and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.jpg$') and (select public.photo_room()));
create policy "fotografii: citire proprie" on storage.objects for select to authenticated using (bucket_id = 'fotografii' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "fotografii: stergere" on storage.objects for delete to authenticated using (
  bucket_id = 'fotografii' and split_part(name, '/', 1) = (select auth.uid())::text and not public.photo_used(name));
