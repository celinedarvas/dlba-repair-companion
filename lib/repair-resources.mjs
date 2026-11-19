const resourcesUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQfz_LLkhFK0XamsCtHEojsVVV_lW0yaTdNfWVDQ2de3xEp8e_JY8lrXXEGr046htATeKQ4u4BRUrCe/pub?gid=1340366861&single=true&output=csv";

export function parseResources(csv) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const endRow = () => { rows.push([...row, field]); row = []; field = ""; };
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (c === '"') {
      if (quoted && csv[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === ",") {
      row.push(field); field = "";
    } else if (!quoted && (c === "\r" || c === "\n")) {
      endRow();
      if (c === "\r" && csv[i + 1] === "\n") i++;
    } else field += c;
  }
  if (quoted) throw new Error("Incomplete CSV field");
  if (row.length || field) endRow();

  const header = rows.shift()?.map(value => value.trim().toLowerCase()) ?? [];
  const columns = ["resource", "category", "description", "url", "show on website"].map(name => header.indexOf(name));
  if (columns.includes(-1)) throw new Error("Unexpected resource columns");
  const seen = new Set();
  const resources = [];
  for (const values of rows) {
    const [name, category, description, href, visible] = columns.map(index => values[index]?.trim() ?? "");
    if (!name || visible.toLowerCase() !== "true") continue;
    let url;
    try { url = new URL(href); } catch { continue; }
    if (url.protocol !== "https:" || url.username || url.password || seen.has(url.href)) continue;
    seen.add(url.href);
    resources.push({name, category, description, url:url.href});
  }
  return resources;
}

export async function repairResources(request, fetcher = fetch) {
  const reply = (body, status = 200) =>
    Response.json(body, {status, headers:{"Cache-Control":"no-store"}});
  if (request.method !== "GET") return reply({error:"Use GET."},405);
  try {
    const response = await fetcher(resourcesUrl, {signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error("Published resources are unavailable");
    return reply({resources:parseResources(await response.text())});
  } catch {
    return reply({error:"Couldn’t load repair resources."},503);
  }
}
