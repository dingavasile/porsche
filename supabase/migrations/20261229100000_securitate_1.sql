-- Securitate, pasul 1. Se rulează ÎNAINTE de publicarea codului; versiunea veche a site-ului merge în continuare cu ea.

-- 1. Limita zilnică numără trimiterile, nu anunțurile rămase: ștergerea unui anunț nu mai eliberează un loc.
create table public.listing_sends (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index on public.listing_sends (user_id, at);
alter table public.listing_sends enable row level security;
revoke all on public.listing_sends from anon, authenticated;
insert into public.listing_sends (user_id, at) select seller_id, created_at from public.listings where created_at > now() - interval '1 day';

create or replace function public.listing_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.profiles; f text; room int;
begin
  select * into p from public.profiles where id = auth.uid();
  if not found then raise exception 'fara_cont'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p.id::text, 0));
  if exists (select 1 from public.client_admin where user_id = p.id and suspended) then raise exception 'cont_suspendat'; end if;
  room := public.client_limit(p.id);
  if (select count(*) from public.listings where seller_id = p.id and status in ('in_asteptare', 'activ')) >= room then raise exception 'limita_anunturi'; end if;
  delete from public.listing_sends where user_id = p.id and at <= now() - interval '1 day';
  if (select count(*) from public.listing_sends where user_id = p.id) >= greatest(20, room) then raise exception 'limita_zilnica'; end if;
  insert into public.listing_sends (user_id) values (p.id);
  foreach f in array new.photos loop
    if f is null or split_part(f, '/', 1) <> p.id::text or not exists (select 1 from storage.objects o where o.bucket_id = 'fotografii' and o.name = f)
      then raise exception 'fotografie_invalida'; end if;
  end loop;
  new.id := gen_random_uuid(); new.seller_id := p.id; new.seller_name := p.name; new.seller_kind := p.kind; new.hidden := false;
  new.seller_verified := coalesce((select verified from public.client_admin where user_id = p.id), false);
  new.status := 'in_asteptare'; new.reject_reason := null; new.created_at := now(); new.published_at := null;
  return new;
end $$;

-- 2. Un singur cont nu poate consuma e-mailurile zilei: după 5 confirmări în 24 de ore, trimiterile noi apar doar în cont și în administrare.
-- Răspunsurile (aprobat, respins, retras) pleacă mereu.
create index on public.mail_queue (user_id, at);
create or replace function public.listing_mail() returns trigger language plpgsql security definer set search_path = '' as $$
declare was text := case when tg_op = 'UPDATE' then old.status end; k text;
begin
  if was = new.status then return null; end if;
  k := case
    when new.status = 'in_asteptare' and was is distinct from 'in_asteptare' then 'primit'
    when was = 'in_asteptare' and new.status = 'activ' then 'aprobat'
    when was = 'in_asteptare' and new.status = 'respins' then 'respins'
    when was in ('activ', 'vandut') and new.status = 'respins' then 'retras' end;
  -- Starea nouă anulează mesajele neplecate ale anunțului; altfel, după o retrimitere, ar pleca de două ori.
  update public.mail_queue set attempts = 5 where listing_id = new.id and sent_at is null;
  if k is null then return null; end if;
  if k = 'primit' and (select count(*) from public.mail_queue where user_id = new.seller_id and kind = 'primit' and at > now() - interval '1 day') >= 5 then return null; end if;
  insert into public.mail_queue (listing_id, user_id, kind) values (new.id, new.seller_id, k);
  if k = 'primit' then insert into public.mail_queue (listing_id, user_id, kind) select new.id, user_id, 'administrator' from public.admins; end if;
  return null;
end $$;

-- 3. Telefonul: de la aceeași conexiune se pot vedea cel mult 30 de numere diferite pe oră și 100 pe zi. Nu păstrăm adresa IP, ci o amprentă cu sare, o zi.
create table public.phone_salt (one boolean primary key default true check (one), salt text not null default gen_random_uuid()::text || gen_random_uuid()::text);
insert into public.phone_salt default values;
create table public.phone_views (
  who text not null, listing_id uuid not null references public.listings (id) on delete cascade,
  at timestamptz not null default now(), primary key (who, listing_id)
);
create index on public.phone_views (at);
create index on public.phone_views (listing_id);
alter table public.phone_salt enable row level security;
alter table public.phone_views enable row level security;
revoke all on public.phone_salt, public.phone_views from anon, authenticated;

-- Cloudflare, aflat în fața Supabase, scrie el cf-connecting-ip. La IPv6 contează rețeaua /64, fiindcă un abonat are toate adresele din ea.
create function public.visitor() returns text language plpgsql stable security definer set search_path = '' as $$
declare h jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb; ip text; net text;
begin
  ip := btrim(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), ''));
  begin
    net := case when family(ip::inet) = 6 then network(set_masklen(ip::inet, 64))::text else host(ip::inet) end;
  exception when others then net := 'necunoscut'; end;
  return encode(sha256(convert_to(net || (select salt from public.phone_salt), 'UTF8')), 'hex');
end $$;
create or replace function public.listing_phone(listing uuid) returns text language plpgsql volatile security definer set search_path = '' as $$
declare l public.listings; v text;
begin
  select * into l from public.listings where id = listing;
  if not found then return null; end if;
  if l.seller_id = auth.uid() or public.is_admin() then return l.phone; end if;
  if l.status <> 'activ' or l.hidden then return null; end if;
  v := public.visitor();
  perform pg_advisory_xact_lock(hashtextextended(v, 1));
  delete from public.phone_views where at <= now() - interval '1 day';
  if not exists (select 1 from public.phone_views where who = v and listing_id = listing) then
    if (select count(*) from public.phone_views where who = v) >= 100 or (select count(*) from public.phone_views where who = v and at > now() - interval '1 hour') >= 30
      then raise exception 'limita_telefoane'; end if;
    insert into public.phone_views (who, listing_id) values (v, listing);
  end if;
  return l.phone;
end $$;
revoke all on function public.visitor() from public, anon, authenticated;

-- 4. Seria de șasiu: public se văd doar primele 11 caractere. Seria întreagă o primesc vânzătorul (pentru anunțurile lui) și administratorul.
alter table public.listings add column vin_public text generated always as (left(vin, 11) || '******') stored;
grant select (vin_public) on public.listings to anon, authenticated;
create function public.full_vins() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(id, vin), '{}') from public.listings where vin is not null and (seller_id = auth.uid() or public.is_admin())
$$;
revoke all on function public.full_vins() from public, anon, authenticated;
grant execute on function public.full_vins() to authenticated;

-- 5. Funcțiile rămase de la pagina „Verificare VIN”, scoasă din site. Tabela vin_events rămâne, închisă, ca să nu se piardă date.
drop function public.vin_history(text);
drop function public.admin_add_vin_event(text, jsonb);
drop function public.admin_delete_vin_event(uuid);
