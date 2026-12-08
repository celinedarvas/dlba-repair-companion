create or replace view public.owner_budget_prices with (security_invoker = true) as
select r.item->>'repair' as repair_name,
(r.item->>'chosen')::numeric as budget_price,
(r.item->>'low')::numeric as estimated_low,
(r.item->>'high')::numeric as estimated_high,
r.item->>'source' as price_source,
case when r.item->>'chosen' is null then 'Needs a price' else 'Priced' end as price_status,
coalesce((p.plan->>'sample')::boolean,false) as is_sample_plan,
p.updated as saved_at,
p.owner_id,
r.item->>'id' as repair_id
from public.owner_plans p
cross join lateral jsonb_array_elements(p.plan->'rows') with ordinality r(item, position);
revoke all on public.owner_budget_prices from public, anon, authenticated;
grant select on public.owner_budget_prices to service_role;
comment on view public.owner_budget_prices is 'Readable saved budget prices. These are planning prices, not confirmed actual paid costs. Null means no price entered. Access is restricted like owner_plans.';
