export async function rehabCostSummary(request, data) {
  const reply = (body, status = 200) =>
    Response.json(body, {status, headers: {"Cache-Control":"no-store"}});
  if (request.method !== "GET") return reply({error:"Use GET."}, 405);
  if (!data) return reply({error:"Survey summary is unavailable."}, 503);
  try {
    const rows = await data("rehab_cost_summary", {
      select:"approach,sample_size,median_cost_usd,average_cost_usd,lower_quartile_usd,upper_quartile_usd",
      order:"sort_order.asc",
    });
    return reply({rows});
  } catch {
    return reply({error:"Survey summary is unavailable."}, 503);
  }
}
