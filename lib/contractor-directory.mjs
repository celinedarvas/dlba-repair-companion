const trades = new Set(["General", "Electrical", "Plumbing", "Heating and cooling"]);
const reply = (data, status = 200) => Response.json(data, {status, headers: {"Cache-Control": "no-store"}});
const clean = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function contractorDirectory(request, db, data) {
  if (!db && !data) return reply({error: "Shared listings are unavailable right now."}, 503);
  try {
    if (request.method === "GET") {
      const rows = data
        ? await data("contractor_listings", {select:"id,name,trade,phone,website,area,address,source,directory_trades,coords",order:"created.desc",limit:200})
        : (await db.prepare("SELECT id,name,trade,phone,website,area,address FROM contractor_listings ORDER BY created DESC LIMIT 200").all()).results;
      return reply({listings: rows.map(({trade, source, directory_trades, ...item}) => ({
          ...item,
          trades: directory_trades?.length ? directory_trades : [trade],
          submitted: source !== "directory",
        }))});
    }
    if (request.method !== "POST") return reply({error: "Use GET or POST."}, 405);
    if (request.headers.get("origin") !== new URL(request.url).origin) return reply({error: "Submit from the contractor directory."}, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({error: "Use the listing form."}, 415);
    const raw = await request.text();
    if (raw.length > 5000) return reply({error: "This listing is too long."}, 413);
    const input = JSON.parse(raw);
    const name = clean(input?.name, 100), trade = input?.trade, area = clean(input?.area, 130);
    const phone = clean(input?.phone, 40).replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    const website = clean(input?.website, 250), address = clean(input?.address, 150);
    if (!name || !trades.has(trade) || !area || !/^\d{10}$/.test(phone) || input?.consent !== true) {
      return reply({error: "Add a business name, trade, Detroit service area, public phone number, and consent to list them."}, 400);
    }
    if (website) {
      let url;
      try { url = new URL(website); } catch {}
      if (url?.protocol !== "https:" || url.username || url.password) return reply({error: "Enter a public website starting with https://."}, 400);
    }
    const id = phone + "|" + trade;
    const created = Date.now();
    const inserted = data
      ? await data("rpc/add_contractor_listing", {}, {method:"POST",body:{listing:{id,name,trade,phone,website,area,address,created}}})
      : (await db.prepare("INSERT OR IGNORE INTO contractor_listings (id,name,trade,phone,website,area,address,created) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM contractor_listings) < 200")
      .bind(id, name, trade, phone, website, area, address, created).run()).meta.changes;
    if (!inserted) return reply({error: "This phone number is already listed for that trade, or the directory is full."}, 409);
    return reply({listing: {id, name, trades: [trade], phone, website, area, address, submitted: true}}, 201);
  } catch {
    return reply({error: "Couldn’t load or save shared listings. Try again."}, 500);
  }
}
