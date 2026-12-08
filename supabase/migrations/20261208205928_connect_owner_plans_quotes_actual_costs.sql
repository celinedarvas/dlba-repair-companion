create table public.owner_plans (
 owner_id text primary key check(length(owner_id) between 1 and 200),
 plan jsonb not null check(jsonb_typeof(plan)='object'),
 updated timestamptz not null default now()
);
create table public.repair_records (
 owner_id text not null check(length(owner_id) between 1 and 200), id uuid not null,
 name text not null, trade text not null, notes text not null default '', message text not null default '',
 photo_ids jsonb not null default '[]' check(jsonb_typeof(photo_ids)='array'),
 versions jsonb not null default '[]' check(jsonb_typeof(versions)='array' and jsonb_array_length(versions)<=50),
 updated timestamptz not null default now(), primary key(owner_id,id)
);
create table public.repair_cost_reports (
 owner_id text not null check(length(owner_id) between 1 and 200), id uuid not null, repair_id text not null,
 repair_name text not null check(length(repair_name) between 1 and 120),
 category text not null check(category in ('General','Electrical','Plumbing','Heating and cooling','Other')),
 amount numeric(12,2) not null check(amount>0 and amount<=100000000),
 completed_on date not null, share_with_research boolean not null default false,
 consented_at timestamptz, updated_at timestamptz not null default now(),
 primary key(owner_id,id), check(not share_with_research or consented_at is not null)
);
alter table public.owner_plans enable row level security;
alter table public.repair_records enable row level security;
alter table public.repair_cost_reports enable row level security;
revoke all on public.owner_plans,public.repair_records,public.repair_cost_reports from public,anon,authenticated;
grant select,insert,update,delete on public.owner_plans,public.repair_records,public.repair_cost_reports to service_role;
create index repair_records_owner_updated_idx on public.repair_records(owner_id,updated desc);
create index repair_cost_reports_shared_category_idx on public.repair_cost_reports(category) where share_with_research;
create function public.save_owner_repair(p_owner text,p_record jsonb,p_quote jsonb default null,p_migration boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.repair_records;
begin
 if p_owner is null or length(p_owner) not between 1 and 200 then raise exception 'Invalid owner'; end if;
 if p_migration then
  insert into public.repair_records(owner_id,id,name,trade,notes,message,photo_ids,versions,updated)
  values(p_owner,(p_record->>'id')::uuid,p_record->>'name',p_record->>'trade',coalesce(p_record->>'notes',''),coalesce(p_record->>'message',''),coalesce(p_record->'photoIds','[]'),coalesce(p_record->'versions','[]'),coalesce((p_record->>'updated')::timestamptz,now()))
  on conflict(owner_id,id) do nothing;
 elsif p_quote is not null then
  insert into public.repair_records(owner_id,id,name,trade,notes,message,photo_ids,versions)
  values(p_owner,(p_record->>'id')::uuid,p_record->>'name',p_record->>'trade',coalesce(p_record->>'notes',''),coalesce(p_record->>'message',''),coalesce(p_record->'photoIds','[]'),coalesce(p_record->'versions','[]')||jsonb_build_array(p_quote))
  on conflict(owner_id,id) do update set versions=public.repair_records.versions||jsonb_build_array(p_quote),updated=now()
  where jsonb_array_length(public.repair_records.versions)<50 and not exists(select 1 from jsonb_array_elements(public.repair_records.versions) v where btrim(v->>'text')=btrim(p_quote->>'text'))
  returning * into r;
  if not found then return jsonb_build_object('conflict',true);end if;
 else
  insert into public.repair_records(owner_id,id,name,trade,notes,message,photo_ids,versions)
  values(p_owner,(p_record->>'id')::uuid,p_record->>'name',p_record->>'trade',coalesce(p_record->>'notes',''),coalesce(p_record->>'message',''),coalesce(p_record->'photoIds','[]'),coalesce(p_record->'versions','[]'))
  on conflict(owner_id,id) do update set name=excluded.name,trade=excluded.trade,notes=excluded.notes,message=excluded.message,photo_ids=excluded.photo_ids,updated=now();
 end if;
 select * into r from public.repair_records where owner_id=p_owner and id=(p_record->>'id')::uuid;
 return jsonb_build_object('record',to_jsonb(r));
end;$$;
revoke all on function public.save_owner_repair(text,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.save_owner_repair(text,jsonb,jsonb,boolean) to service_role;
create view public.shared_repair_cost_summary with(security_invoker=true) as
 select category,count(*)::integer as sample_size,count(distinct owner_id)::integer as owner_count,
 percentile_cont(0.5) within group(order by amount) as median_cost_usd,
 percentile_cont(0.25) within group(order by amount) as lower_quartile_usd,
 percentile_cont(0.75) within group(order by amount) as upper_quartile_usd
 from public.repair_cost_reports where share_with_research and consented_at is not null
 group by category having count(distinct owner_id)>=5;
revoke all on public.shared_repair_cost_summary from public,anon,authenticated;
grant select on public.shared_repair_cost_summary to service_role;
