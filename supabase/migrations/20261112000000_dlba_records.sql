create table if not exists public.contractor_listings (
  id text primary key,
  name text not null,
  trade text not null check (trade in ('General', 'Electrical', 'Plumbing', 'Heating and cooling')),
  phone text not null,
  website text not null,
  area text not null,
  address text not null,
  created bigint not null
);

create table if not exists public.home_manual_records (
  owner_id text not null,
  id uuid not null,
  record jsonb not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.contractor_listings enable row level security;
alter table public.home_manual_records enable row level security;
revoke all on public.contractor_listings, public.home_manual_records from anon, authenticated;
grant select, insert on public.contractor_listings to service_role;
grant select, insert, delete on public.home_manual_records to service_role;

create or replace function public.add_contractor_listing(listing jsonb)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  -- Serialize submissions so concurrent requests respect the directory limit.
  lock table public.contractor_listings in share row exclusive mode;
  if (select count(*) from public.contractor_listings) >= 200 then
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
