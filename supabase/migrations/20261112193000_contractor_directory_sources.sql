alter table public.contractor_listings
  add column if not exists source text not null default 'business_submission'
    check (source in ('directory', 'business_submission')),
  add column if not exists directory_trades text[],
  add column if not exists coords double precision[];

create or replace function public.add_contractor_listing(listing jsonb)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  lock table public.contractor_listings in share row exclusive mode;
  if (select count(*) from public.contractor_listings) >= 200
     or exists (
       select 1 from public.contractor_listings
       where regexp_replace(phone, '[^0-9]', '', 'g') = listing->>'phone'
         and (trade = listing->>'trade' or listing->>'trade' = any(directory_trades))
     ) then
    return false;
  end if;
  insert into public.contractor_listings (id, name, trade, phone, website, area, address, created)
  values (listing->>'id', listing->>'name', listing->>'trade', listing->>'phone',
          listing->>'website', listing->>'area', listing->>'address', (listing->>'created')::bigint)
  on conflict (id) do nothing;
  return found;
end;
$$;
revoke all on function public.add_contractor_listing(jsonb) from public, anon, authenticated;
grant execute on function public.add_contractor_listing(jsonb) to service_role;
