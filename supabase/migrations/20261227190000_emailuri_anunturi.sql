-- E-mailurile despre anunțuri: baza le pune în coadă, serverul site-ului le ia de aici și le trimite prin Resend.
-- Browserul nu poate citi coada, nu poate adăuga în ea și nu alege nici destinatarul, nici textul.
create table public.mail_queue (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('primit', 'aprobat', 'respins', 'retras', 'administrator')),
  at timestamptz not null default now(),
  attempts int not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz
);
create index on public.mail_queue (at) where sent_at is null;
-- Amprenta SHA-256 a cheii pe care o are doar serverul (MAIL_QUEUE_KEY). Fără rând aici, coada nu se poate citi.
create table public.mail_key (one boolean primary key default true check (one), hash text not null check (hash ~ '^[0-9a-f]{64}$'));
alter table public.mail_queue enable row level security;
alter table public.mail_key enable row level security;
revoke all on public.mail_queue, public.mail_key from anon, authenticated;

create function public.listing_mail() returns trigger language plpgsql security definer set search_path = '' as $$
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
  insert into public.mail_queue (listing_id, user_id, kind) values (new.id, new.seller_id, k);
  if k = 'primit' then insert into public.mail_queue (listing_id, user_id, kind) select new.id, user_id, 'administrator' from public.admins; end if;
  return null;
end $$;
create trigger listing_mail after insert or update of status on public.listings for each row execute function public.listing_mail();

create function public.mail_key_ok(key text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mail_key where hash = encode(sha256(convert_to(key, 'UTF8')), 'hex'))
$$;

-- Ia următoarele mesaje: maximum 60 pe zi (planul gratuit Resend are 100, împărțite cu facturile), cel mult 5 încercări, cel mult 2 zile.
-- Întâi răspunsurile către vânzători. Un mesaj depășit de o altă stare a anunțului nu mai pleacă.
create function public.mail_claim(key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare room int; res jsonb;
begin
  if not public.mail_key_ok(key) then raise exception 'nepermis'; end if;
  perform pg_advisory_xact_lock(hashtextextended('mail_queue', 0));
  delete from public.mail_queue where at < now() - interval '30 days';
  select 60 - count(*) into room from public.mail_queue where claimed_at > now() - interval '1 day';
  with next as (
    select q.id from public.mail_queue q join public.listings l on l.id = q.listing_id
     where q.sent_at is null and q.attempts < 5 and q.at > now() - interval '2 days' and (q.claimed_at is null or q.claimed_at < now() - interval '10 minutes')
       and case q.kind when 'aprobat' then l.status = 'activ' and not l.hidden when 'respins' then l.status = 'respins' when 'retras' then l.status = 'respins' else l.status = 'in_asteptare' end
     order by q.kind in ('primit', 'administrator'), q.at limit least(20, greatest(room, 0))
  ), taken as (
    update public.mail_queue q set claimed_at = now(), attempts = q.attempts + 1 from next where q.id = next.id returning q.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'email', u.email, 'listing', l.id, 'name', btrim(concat_ws(' ', l.make, l.model, l.trim)),
      'year', l.year, 'km', l.km, 'fuel', l.fuel, 'photo', l.photos[1], 'reason', l.reject_reason, 'seller', l.seller_name, 'city', l.city) order by t.at), '[]') into res
    from taken t join public.listings l on l.id = t.listing_id join auth.users u on u.id = t.user_id where u.email is not null;
  return res;
end $$;

create function public.mail_sent(key text, mail uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.mail_key_ok(key) then raise exception 'nepermis'; end if;
  update public.mail_queue set sent_at = now() where id = mail;
end $$;

revoke all on function public.listing_mail(), public.mail_key_ok(text), public.mail_claim(text), public.mail_sent(text, uuid) from public, anon, authenticated;
grant execute on function public.mail_claim(text), public.mail_sent(text, uuid) to anon;
