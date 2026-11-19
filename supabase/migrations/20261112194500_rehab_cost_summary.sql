create table if not exists public.rehab_cost_summary (
  approach text primary key check (approach in ('DIY only','Contractor only','Both')),
  sample_size integer not null check (sample_size > 0),
  median_cost_usd numeric(12,2) not null check (median_cost_usd >= 0),
  average_cost_usd numeric(12,2) not null check (average_cost_usd >= 0),
  sort_order smallint not null unique
);

alter table public.rehab_cost_summary enable row level security;
revoke all on public.rehab_cost_summary from public, anon, authenticated;
grant select on public.rehab_cost_summary to service_role;

insert into public.rehab_cost_summary (approach,sample_size,median_cost_usd,average_cost_usd,sort_order) values
 ('DIY only',14,18000,22289.29,1),
 ('Contractor only',14,65000,71646.43,2),
 ('Both',97,35000,53536.29,3)
on conflict (approach) do nothing;
