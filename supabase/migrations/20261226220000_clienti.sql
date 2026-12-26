-- Gestiunea clienților, contracte, suspendare și registrul propriu de istoric după VIN.
-- Tabelele noi nu sunt accesibile direct din site; totul trece prin funcțiile de mai jos.

create table public.client_admin (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  verified boolean not null default false,
  suspended boolean not null default false,
  suspend_reason text check (char_length(suspend_reason) <= 500),
  listing_limit int not null default 10 check (listing_limit between 0 and 1000),
  plan text not null default 'gratuit' check (plan in ('gratuit', 'abonament', 'comision')),
  fee numeric(10,2) not null default 0 check (fee between 0 and 100000),
  commission numeric(5,2) not null default 0 check (commission between 0 and 100),
  starts date, ends date, check (ends >= starts),
  note text not null default '' check (char_length(note) <= 4000),
  updated_at timestamptz not null default now()
);
create table public.client_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  admin_id uuid, action text not null, created_at timestamptz not null default now()
);
create index on public.client_log (user_id, id desc);
create table public.vin_events (
  id uuid primary key default gen_random_uuid(),
  vin text not null check (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  kind text not null check (kind in ('Rulaj', 'Service', 'ITP', 'Daună', 'Furt', 'Altele')),
  at date not null check (at >= '1950-01-01'),
  km int check (km between 0 and 2000000),
  source text not null check (char_length(btrim(source)) between 2 and 80),
  note text not null default '' check (char_length(note) <= 500),
  created_by uuid, created_at timestamptz not null default now()
);
create index on public.vin_events (vin, at);
create index on public.listings (vin);
alter table public.client_admin enable row level security;
alter table public.client_log enable row level security;
alter table public.vin_events enable row level security;
revoke all on public.client_admin, public.client_log, public.vin_events from anon, authenticated;

alter table public.listings add column hidden boolean not null default false, add column seller_verified boolean not null default false;
grant select (hidden, seller_verified) on public.listings to anon, authenticated;
drop policy "anunturi publice" on public.listings;
create policy "anunturi publice" on public.listings for select to anon, authenticated using ((status in ('activ', 'vandut') and not hidden) or seller_id = (select auth.uid()) or (select public.is_admin()));
create or replace function public.listing_phone(listing uuid) returns text language sql stable security definer set search_path = '' as $$
  select phone from public.listings where id = listing and ((status = 'activ' and not hidden) or seller_id = auth.uid() or public.is_admin())
$$;

-- Limita vine din contract; după expirare revine la 10.
create function public.client_limit(client uuid) returns int language sql stable security definer set search_path = '' as $$
  select coalesce((select case when ends < current_date then least(listing_limit, 10) else listing_limit end from public.client_admin where user_id = client), 10)
$$;
create or replace function public.listing_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.profiles; f text; room int;
begin
  select * into p from public.profiles where id = auth.uid();
  if not found then raise exception 'fara_cont'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p.id::text, 0));
  if exists (select 1 from public.client_admin where user_id = p.id and suspended) then raise exception 'cont_suspendat'; end if;
  room := public.client_limit(p.id);
  if (select count(*) from public.listings where seller_id = p.id and status in ('in_asteptare', 'activ')) >= room then raise exception 'limita_anunturi'; end if;
  if (select count(*) from public.listings where seller_id = p.id and created_at > now() - interval '1 day') >= greatest(20, room) then raise exception 'limita_anunturi'; end if;
  foreach f in array new.photos loop
    if f is null or split_part(f, '/', 1) <> p.id::text or not exists (select 1 from storage.objects o where o.bucket_id = 'fotografii' and o.name = f)
      then raise exception 'fotografie_invalida'; end if;
  end loop;
  new.id := gen_random_uuid(); new.seller_id := p.id; new.seller_name := p.name; new.seller_kind := p.kind; new.hidden := false;
  new.seller_verified := coalesce((select verified from public.client_admin where user_id = p.id), false);
  new.status := 'in_asteptare'; new.reject_reason := null; new.created_at := now(); new.published_at := null;
  return new;
end $$;
create or replace function public.set_listing_state(listing uuid, state text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.client_admin where user_id = auth.uid() and suspended) then raise exception 'cont_suspendat'; end if;
  if state <> 'vandut' then
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
    if (select count(*) from public.listings where seller_id = auth.uid() and status in ('in_asteptare', 'activ')) >= public.client_limit(auth.uid()) then raise exception 'limita_anunturi'; end if;
  end if;
  update public.listings set status = state, reject_reason = null
   where id = listing and seller_id = auth.uid()
     and (status, state) in (('activ', 'vandut'), ('vandut', 'activ'), ('respins', 'in_asteptare'));
  if not found then raise exception 'nepermis'; end if;
end $$;
create or replace function public.photo_room() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < greatest(200, public.client_limit(auth.uid()) * 20) from storage.objects where bucket_id = 'fotografii' and split_part(name, '/', 1) = auth.uid()::text
$$;

-- Un client verificat care își schimbă numele trebuie verificat din nou.
create function public.profile_renamed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.name is distinct from old.name and not public.is_admin() then
    update public.client_admin set verified = false where user_id = new.id and verified;
    if found then insert into public.client_log (user_id, action) values (new.id, 'Și-a schimbat numele. Verificarea a fost retrasă.'); end if;
    update public.listings set seller_verified = false where seller_id = new.id and seller_verified;
  end if;
  return new;
end $$;
create trigger profile_renamed after update on public.profiles for each row execute function public.profile_renamed();

create function public.my_account() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('verified', coalesce(c.verified, false), 'suspended', coalesce(c.suspended, false), 'reason', c.suspend_reason, 'limit', public.client_limit(p.id))
    from public.profiles p left join public.client_admin c on c.user_id = p.id where p.id = auth.uid()
$$;

create function public.admin_clients() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'kind', p.kind, 'name', p.name, 'phone', p.phone, 'cui', p.cui, 'created', p.created_at,
      'email', u.email, 'confirmed', u.email_confirmed_at is not null, 'seen', u.last_sign_in_at, 'admin', a.user_id is not null,
      'verified', coalesce(c.verified, false), 'suspended', coalesce(c.suspended, false), 'reason', c.suspend_reason, 'limit', coalesce(c.listing_limit, 10),
      'plan', coalesce(c.plan, 'gratuit'), 'fee', coalesce(c.fee, 0), 'commission', coalesce(c.commission, 0), 'starts', c.starts, 'ends', c.ends, 'note', coalesce(c.note, '')) order by p.created_at desc)
    from public.profiles p join auth.users u on u.id = p.id left join public.client_admin c on c.user_id = p.id left join public.admins a on a.user_id = p.id), '[]');
end $$;
create function public.admin_client_log(client uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', l.created_at, 'action', l.action, 'by', p.name) order by l.id desc)
    from (select * from public.client_log where user_id = client order by id desc limit 100) l left join public.profiles p on p.id = l.admin_id), '[]');
end $$;
create function public.admin_save_client(client uuid, data jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare p public.profiles; c public.client_admin; n public.client_admin; what text[] := '{}';
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  select * into p from public.profiles where id = client for update;
  if not found then raise exception 'nepermis'; end if;
  insert into public.client_admin (user_id) values (client) on conflict do nothing;
  select * into c from public.client_admin where user_id = client for update;
  if (p.name, p.phone, p.kind, coalesce(p.cui, '')) is distinct from (data ->> 'name', data ->> 'phone', data ->> 'kind', coalesce(data ->> 'cui', '')) then what := what || 'date de contact'::text; end if;
  update public.profiles set name = btrim(data ->> 'name'), phone = data ->> 'phone', kind = data ->> 'kind', cui = nullif(data ->> 'cui', '') where id = client;
  update public.client_admin set verified = (data ->> 'verified')::boolean, listing_limit = (data ->> 'limit')::int, plan = data ->> 'plan', fee = (data ->> 'fee')::numeric,
    commission = (data ->> 'commission')::numeric, starts = nullif(data ->> 'starts', '')::date, ends = nullif(data ->> 'ends', '')::date, note = coalesce(data ->> 'note', ''), updated_at = now()
   where user_id = client returning * into n;
  update public.listings set seller_name = btrim(data ->> 'name'), seller_kind = data ->> 'kind', seller_verified = n.verified where seller_id = client;
  if n.verified <> c.verified then what := what || case when n.verified then 'marcat verificat' else 'verificare retrasă' end; end if;
  if (n.plan, n.fee, n.commission, n.listing_limit, n.starts, n.ends) is distinct from (c.plan, c.fee, c.commission, c.listing_limit, c.starts, c.ends) then what := what || format('contract %s, limită %s', case n.plan when 'abonament' then 'cu abonament de ' || replace(n.fee::text, '.', ',') || ' € pe lună' when 'comision' then 'cu comision de ' || replace(n.commission::text, '.', ',') || '%' else 'gratuit' end, n.listing_limit); end if;
  if n.note <> c.note then what := what || 'notițe'::text; end if;
  if cardinality(what) > 0 then insert into public.client_log (user_id, admin_id, action) values (client, auth.uid(), 'Modificat: ' || array_to_string(what, '; ')); end if;
end $$;
create function public.admin_suspend_client(client uuid, suspend boolean, reason text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() or suspend is null or exists (select 1 from public.admins where user_id = client) then raise exception 'nepermis'; end if;
  if suspend and coalesce(btrim(reason), '') = '' then raise exception 'lipseste_motivul'; end if;
  perform pg_advisory_xact_lock(hashtextextended(client::text, 0));
  insert into public.client_admin (user_id, suspended, suspend_reason) values (client, suspend, case when suspend then btrim(reason) end)
    on conflict (user_id) do update set suspended = excluded.suspended, suspend_reason = excluded.suspend_reason, updated_at = now();
  update public.listings set hidden = suspend where seller_id = client;
  insert into public.client_log (user_id, admin_id, action) values (client, auth.uid(), case when suspend then 'Cont suspendat: ' || btrim(reason) else 'Cont reactivat' end);
end $$;
create function public.admin_withdraw_listing(listing uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
declare l public.listings;
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  if coalesce(btrim(reason), '') = '' then raise exception 'lipseste_motivul'; end if;
  update public.listings set status = 'respins', reject_reason = btrim(reason), published_at = null where id = listing and status in ('activ', 'vandut') returning * into l;
  if not found then raise exception 'nepermis'; end if;
  insert into public.client_log (user_id, admin_id, action) values (l.seller_id, auth.uid(), format('Anunț retras: %s %s. %s', l.make, l.model, btrim(reason)));
end $$;

-- Registrul propriu: înregistrări adăugate de administrator plus rulajele din anunțurile publice.
create function public.vin_history(code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.at, x.km), '[]') from (
    select id, kind, at, km, source, note from public.vin_events where vin = code
    union all select null, 'Anunț', created_at::date, km, 'Anunț pe site, declarat de vânzător', '' from public.listings where vin = code and status in ('activ', 'vandut') and not hidden) x
$$;
create function public.admin_add_vin_event(code text, data jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  if (data ->> 'at')::date > current_date + 1 then raise exception 'data_viitoare'; end if;
  insert into public.vin_events (vin, kind, at, km, source, note, created_by) values (code, data ->> 'kind', (data ->> 'at')::date, nullif(data ->> 'km', '')::int, btrim(data ->> 'source'), coalesce(data ->> 'note', ''), auth.uid());
end $$;
create function public.admin_delete_vin_event(event uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nepermis'; end if;
  delete from public.vin_events where id = event;
end $$;

revoke all on function public.client_limit(uuid), public.profile_renamed(), public.my_account(), public.admin_clients(), public.admin_client_log(uuid), public.admin_save_client(uuid, jsonb), public.admin_suspend_client(uuid, boolean, text),
  public.admin_withdraw_listing(uuid, text), public.vin_history(text), public.admin_add_vin_event(text, jsonb), public.admin_delete_vin_event(uuid) from public, anon, authenticated;
grant execute on function public.vin_history(text) to anon, authenticated;
grant execute on function public.my_account(), public.admin_clients(), public.admin_client_log(uuid), public.admin_save_client(uuid, jsonb), public.admin_suspend_client(uuid, boolean, text),
  public.admin_withdraw_listing(uuid, text), public.admin_add_vin_event(text, jsonb), public.admin_delete_vin_event(uuid) to authenticated;
