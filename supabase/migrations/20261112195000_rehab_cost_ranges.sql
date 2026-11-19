alter table public.rehab_cost_summary
  add column if not exists lower_quartile_usd numeric(12,2) check (lower_quartile_usd between 0 and median_cost_usd),
  add column if not exists upper_quartile_usd numeric(12,2) check (upper_quartile_usd >= median_cost_usd);

-- Inclusive 25th and 75th percentiles from the Survey Data workbook tab.
update public.rehab_cost_summary as summary
set lower_quartile_usd = quartiles.low, upper_quartile_usd = quartiles.high
from (values ('DIY only',7750,33750),('Contractor only',41250,95000),('Both',20000,60000))
  as quartiles(approach,low,high)
where summary.approach = quartiles.approach
  and summary.lower_quartile_usd is null and summary.upper_quartile_usd is null;
