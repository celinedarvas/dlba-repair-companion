const reply = (body, status = 200) => Response.json(body, {status, headers:{"Cache-Control":"private, no-store", "Vary":"Cookie"}});
const clean = (value, max) => typeof value === "string" && value.trim().length <= max ? value.trim() : "";

export async function contractorReferences(request, db, access = {}) {
  if (!db) return reply({error:"Shared recommendations are unavailable."},503);
  const url = new URL(request.url);
  const owner = request.headers.get("oai-authenticated-user-id");
  const method = request.method;
  if (!["GET","POST","DELETE"].includes(method)) return reply({error:"Method unavailable."},405);
  if (method !== "GET" && request.headers.get("origin") !== url.origin) return reply({error:"Use the directory form."},403);
  if (method !== "GET" && !owner) return reply({error:"Sign in to share or remove your recommendation."},401);

  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS contractor_references (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, contractor TEXT NOT NULL, neighborhood TEXT NOT NULL,
      work TEXT NOT NULL, phone TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(owner, contractor)
    )`).run();
    const listColumns = () => db.prepare("PRAGMA table_info(contractor_references)").all();
    if (!(await listColumns()).results.some(column => column.name === "rating")) {
      try {
        await db.prepare("ALTER TABLE contractor_references ADD COLUMN rating INTEGER CHECK(rating BETWEEN 1 AND 5)").run();
      } catch (error) {
        if (!(await listColumns()).results.some(column => column.name === "rating")) throw error;
      }
    }
    await db.prepare(`CREATE TABLE IF NOT EXISTS homeowner_contractors (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, trade TEXT NOT NULL, phone TEXT NOT NULL, area TEXT NOT NULL
    )`).run();
    if (!(await listColumns()).results.some(column => column.name === "phone_scope")) {
      try { await db.prepare("ALTER TABLE contractor_references ADD COLUMN phone_scope TEXT NOT NULL DEFAULT 'private'").run(); }
      catch(error) { if (!(await listColumns()).results.some(column => column.name === "phone_scope")) throw error; }
    }
    if (method === "GET") {
      const {results} = await db.prepare("SELECT id,owner,contractor,neighborhood,work,phone,rating,phone_scope FROM contractor_references ORDER BY created DESC LIMIT 200").all();
      const listings = await db.prepare("SELECT id,name,trade,phone,area FROM homeowner_contractors AS listing WHERE EXISTS (SELECT 1 FROM contractor_references WHERE contractor = listing.id)").all();
      const ratings = Object.values(results.reduce((all,row)=>{ if(Number.isInteger(row.rating)){const item=all[row.contractor]??={contractor:row.contractor,total:0,count:0}; item.total+=row.rating;item.count++;}return all;},{})).map(({contractor,total,count})=>({contractor,average:total/count,count}));
      const visible=results.filter(()=>access.ownerAccess).map(({owner:author,phone,phone_scope,...record})=>({...record,phone:access.ownerAccess && phone_scope==='owners'?phone:'',canRemove:author===owner}));
      return reply({listings:listings.results.map(({trade,...listing})=>({...listing,trades:[trade],homeownerListed:true})),ratings,references:visible,ownerAccess:Boolean(access.ownerAccess)});
    }
    if (method === "DELETE") {
      await db.prepare("DELETE FROM contractor_references WHERE id = ? AND owner = ?").bind(url.searchParams.get("id"),owner).run();
      return reply({removed:true});
    }
    if (!access.ownerAccess) return reply({error:"Approved DLBA owner access is required to post a homeowner review. Log in using the owner details provided after purchase."},403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({error:"Use the directory form."},415);
    const raw = await request.text();
    if (raw.length > 5000) return reply({error:"This recommendation is too long."},413);
    let input;
    try { input = JSON.parse(raw); } catch { return reply({error:"Check your recommendation."},400); }
    let contractor = clean(input?.contractor,200);
    let listing;
    if (contractor === "new") {
      const name = clean(input.contractorName,100);
      const trade = clean(input.contractorTrade,40);
      const area = clean(input.contractorArea,100);
      const businessPhone = clean(input.contractorPhone,40).replace(/\D/g,"").replace(/^1(?=\d{10}$)/,"");
      if (!name || !area || !["General","Electrical","Plumbing","Heating and cooling","Other"].includes(trade) ||
          (input.contractorPhone && (!/^\d{10}$/.test(businessPhone) || input.publicContact !== true))) {
        return reply({error:"Add a contractor name, trade and service area. Share a phone number only if it is public or the contractor agreed."},400);
      }
      const identity = [businessPhone || name.toLowerCase().replace(/\s+/g," "),trade,businessPhone ? "" : area.toLowerCase()].join("|");
      const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(identity));
      contractor = "homeowner-" + Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
      listing = {id:contractor,name,trades:[trade],area,phone:businessPhone,homeownerListed:true};
    }
    const neighborhood = clean(input?.neighborhood,100);
    const description = clean(input?.work,400);
    const feedback = clean(input?.feedback,400);
    const work = feedback ? description + "\nFeedback: " + feedback : description;
    const phone = input?.sharePhone === true && input?.phoneAudience === "owners" ? clean(input.phone,40).replace(/\D/g,"").replace(/^1(?=\d{10}$)/,"") : "";
    if (!contractor || !neighborhood || !description || (listing && !feedback) || input?.consent !== true || (input.sharePhone === true && !/^\d{10}$/.test(phone))) {
      return reply({error:"Choose a contractor, describe the work and neighborhood, and confirm what you want to share."},400);
    }
    const rating = input.rating;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return reply({error:"Choose a rating from 1 to 5 stars."},400);
    }
    const id = crypto.randomUUID();
    const insert = db.prepare("INSERT OR IGNORE INTO contractor_references (id,owner,contractor,neighborhood,work,phone,created,rating,phone_scope) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM contractor_references) < 200")
      .bind(id,owner,contractor,neighborhood,work,phone,Date.now(),rating,phone ? "owners" : "private");
    const [result] = listing ? await db.batch([insert, db.prepare("INSERT OR IGNORE INTO homeowner_contractors (id,name,trade,phone,area) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM contractor_references WHERE id = ?)").bind(listing.id,listing.name,listing.trades[0],listing.phone,listing.area,id)]) : [await insert.run()];
    if (!result.meta.changes) return reply({error:"You already recommended this contractor, or the directory is full."},409);
    return reply({listing,reference:{id,contractor,neighborhood,work,phone,rating,canRemove:true}},201);
  } catch {
    return reply({error:"The directory couldn’t load or save recommendations. Try again."},503);
  }
}
