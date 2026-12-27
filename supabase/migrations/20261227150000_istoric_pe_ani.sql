-- Istoricul scris de vânzător, pe ani: [{"year": 2024, "km": 38000, "text": "Revizie anuală"}]. Kilometrii pot lipsi.
-- Doar adaugă o coloană; anunțurile existente rămân valabile, cu istoricul gol.
alter table public.listings add column history jsonb not null default '[]';

-- Rulează după listing_guard și listing_guard_extra (ordine alfabetică). Păstrează doar cele trei câmpuri, în ordinea anilor.
create function public.listing_history() returns trigger language plpgsql security definer set search_path = '' as $$
declare x jsonb;
begin
  if jsonb_typeof(new.history) is distinct from 'array' then raise exception 'istoric_invalid'; end if;
  if jsonb_array_length(new.history) > 20 then raise exception 'istoric_invalid'; end if;
  for x in select value from jsonb_array_elements(new.history) loop
    if jsonb_typeof(x) <> 'object'
      or jsonb_typeof(x -> 'year') is distinct from 'number' or (x ->> 'year') !~ '^(19|20)[0-9]{2}$'
      or coalesce(jsonb_typeof(x -> 'km'), 'null') not in ('number', 'null') or coalesce(x ->> 'km', '0') !~ '^[0-9]{1,7}$'
      or jsonb_typeof(x -> 'text') is distinct from 'string' or char_length(btrim(x ->> 'text')) not between 3 and 160
      then raise exception 'istoric_invalid'; end if;
    if (x ->> 'year')::int > extract(year from now())::int or (x ->> 'km')::int > 2000000 then raise exception 'istoric_invalid'; end if;
  end loop;
  new.history := coalesce((select jsonb_agg(jsonb_build_object('year', (v ->> 'year')::int, 'km', (v ->> 'km')::int, 'text', btrim(v ->> 'text')) order by (v ->> 'year')::int, (v ->> 'km')::int nulls last, n)
    from jsonb_array_elements(new.history) with ordinality as t(v, n)), '[]');
  return new;
end $$;
revoke all on function public.listing_history() from public, anon, authenticated;
create trigger listing_guard_history before insert on public.listings for each row execute function public.listing_history();

grant select (history), insert (history) on public.listings to authenticated;
grant select (history) on public.listings to anon;
