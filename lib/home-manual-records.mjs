const reply = (value, status = 200) =>
  Response.json(value, {status, headers: {"Cache-Control": "no-store"}});
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const sources = new Set(["Bought by me", "Contractor work", "Work I did", "Permit or inspection"]);
const limits = {title:120, brand:100, model:120, who:120, coverage:250, notes:2500, repair:36, date:10, warranty:10, permitType:100, permitNumber:80, permitDue:10, attachmentId:90};

function normalize(input) {
  if (!uuid.test(input?.id ?? "") || !sources.has(input.source)) return null;
  const record = {source:input.source};
  for (const [field, max] of Object.entries(limits)) {
    const value = input[field] ?? "";
    if (typeof value !== "string" || value.length > max) return null;
    record[field] = value.trim();
  }
  if (!record.title || (record.repair && !uuid.test(record.repair))) return null;
  if (record.attachmentId && !/^whole-house_[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(jpg|png|webp)$/.test(record.attachmentId)) return null;
  for (const field of ["date", "warranty", "permitDue"]) {
    const date = record[field];
    if (!date) continue;
    const time = Date.parse(date + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(time) ||
        new Date(time).toISOString().slice(0,10) !== date) return null;
  }
  return {id:input.id.toLowerCase(), record};
}

export async function homeManualRecords(request, data) {
  if (!data) return reply({enabled:false});
  const owner = request.headers.get("oai-authenticated-user-id");
  if (!owner || !request.headers.get("oai-authenticated-user-email")) {
    return reply({error:"Sign in to save your records across devices."}, 401);
  }
  const url = new URL(request.url);
  const scope = {owner_id:"eq." + owner};
  try {
    if (request.method === "GET") {
      const records = [];
      const pageSize = 500;
      for (let offset = 0;; offset += pageSize) {
        const rows = await data("home_manual_records", {...scope, select:"id,record", order:"created_at.asc,id.asc", limit:pageSize, offset});
        records.push(...rows.map(({id,record}) => ({...record,id})));
        if (rows.length < pageSize) break;
      }
      return reply({enabled:true, records});
    }
    if (!["POST","DELETE"].includes(request.method)) return reply({error:"Use GET, POST, or DELETE."}, 405);
    if (request.headers.get("origin") !== url.origin) return reply({error:"Make changes from the Repairs, Warranties & Permits."}, 403);
    if (request.method === "DELETE") {
      const id = url.searchParams.get("id");
      if (!uuid.test(id ?? "")) return reply({error:"Choose a saved record."}, 400);
      await data("home_manual_records", {...scope,id:"eq." + id}, {method:"DELETE"});
      return reply({saved:true});
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({error:"Use the Repairs, Warranties & Permits form."}, 415);
    const raw = await request.text();
    if (raw.length > 16000) return reply({error:"This record is too long."}, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return reply({error:"This record could not be read."}, 400); }
    const entry = normalize(input);
    if (!entry) return reply({error:"Check the name, dates, and other details."}, 400);
    await data("home_manual_records", {on_conflict:"owner_id,id"}, {
      method:"POST", body:{...entry,owner_id:owner}, prefer:"resolution=ignore-duplicates,return=minimal",
    });
    return reply({record:{...entry.record,id:entry.id}}, 201);
  } catch {
    return reply({error:"Couldn’t reach your saved records. Try again."}, 503);
  }
}
