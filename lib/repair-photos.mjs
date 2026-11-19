const bucket = "repair-photos";
const limit = 5 * 1024 * 1024;
const uuid = "[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}";
const repairId = new RegExp("^" + uuid + "$");
const category = "electrical|plumbing|heating-cooling|roof|walls|whole-house";
const photoId = new RegExp("^(" + category + ")_(" + uuid + ")\\.(jpg|png|webp)$");
const mime = {jpg:"image/jpeg",png:"image/png",webp:"image/webp"};
const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply = (data,status=200) => Response.json(data,{status,headers});
const matches = (bytes,extension) => extension === "jpg"
  ? bytes[0]===255 && bytes[1]===216 && bytes[2]===255
  : extension === "png"
    ? [137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value)
    : String.fromCharCode(...bytes.slice(0,4))==="RIFF" && String.fromCharCode(...bytes.slice(8,12))==="WEBP";

export async function repairPhotos(request,env,fetcher=fetch) {
  const owner = request.headers.get("oai-authenticated-user-id");
  if (!owner || !request.headers.get("oai-authenticated-user-email")) return reply({error:"Sign in to save or open repair photos."},401);
  const url = new URL(request.url);
  const repair = url.searchParams.get("repair") ?? "";
  const photo = url.searchParams.get("photo");
  const match = photo?.match(photoId);
  if (!repairId.test(repair) || (photo && !match)) return reply({error:"Choose a saved repair and a valid photo."},400);
  if (request.method !== "GET" && request.headers.get("origin") !== url.origin) return reply({error:"Open the repair photos section to make changes."},403);

  try {
    const origin = new URL(env.SUPABASE_URL);
    const key = env.SUPABASE_SERVER_KEY;
    if (origin.protocol!=="https:" || !/^[a-z0-9]+\.supabase\.co$/.test(origin.hostname) || !key) throw Error("Storage unavailable");
    const hash = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(owner));
    const prefix = Array.from(new Uint8Array(hash),value=>value.toString(16).padStart(2,"0")).join("") + "/" + repair;
    const object = prefix + "/" + photo;
    const storage = async (path, options={}) => {
      const response = await fetcher(new URL("/storage/v1/object/" + path,origin),{
        ...options, signal:AbortSignal.timeout(12000),
        headers:{apikey:key,...(key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+key}),...options.headers},
      });
      return response;
    };
    if (request.method === "GET" && !photo) {
      const photos = [];
      const pageSize = 100;
      for (let offset=0;;offset+=pageSize) {
        const response = await storage("list/"+bucket,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefix,limit:pageSize,offset,sortBy:{column:"name",order:"asc"}})});
        if (!response.ok) throw Error("Cannot list");
        const entries = await response.json();
        for (const {name} of entries) {
          const parsed = name.match(photoId);
          if (parsed) photos.push({id:name,category:parsed[1]});
        }
        if (entries.length < pageSize) break;
      }
      return reply({photos});
    }
    if (!match) return reply({error:"Choose a photo."},400);
    if (request.method === "GET") {
      const response = await storage("authenticated/"+bucket+"/"+object);
      if (response.status===404 || response.status===400) return reply({error:"Photo not found."},404);
      if (!response.ok) throw Error("Cannot read");
      return new Response(response.body,{headers:{...headers,"Content-Type":mime[match[3]]}});
    }
    if (request.method === "POST") {
      if (request.headers.get("content-type") !== mime[match[3]]) return reply({error:"Choose a JPG, PNG, or WebP photo."},415);
      if (Number(request.headers.get("content-length"))>limit) return reply({error:"Choose a photo up to 5 MB."},413);
      const reader = request.body?.getReader();
      if (!reader) return reply({error:"Choose a photo."},400);
      const parts = [];
      let size = 0;
      for (;;) {
        const {done,value} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size>limit) { await reader.cancel(); return reply({error:"Choose a photo up to 5 MB."},413); }
        parts.push(value);
      }
      const blob = new Blob(parts,{type:mime[match[3]]});
      if (!matches(new Uint8Array(await blob.slice(0,12).arrayBuffer()),match[3])) return reply({error:"This file doesn’t match its image type."},415);
      const response = await storage(bucket+"/"+object,{method:"POST",headers:{"Content-Type":blob.type,"x-upsert":"true"},body:blob});
      if (!response.ok) throw Error("Cannot write");
      return reply({id:photo,category:match[1]},201);
    }
    if (request.method === "DELETE") {
      const response = await storage(bucket,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefixes:[object]})});
      if (!response.ok) throw Error("Cannot delete");
      return reply({deleted:true});
    }
    return reply({error:"Use GET, POST, or DELETE."},405);
  } catch {
    return reply({error:"Couldn’t reach photo storage. Try again."},503);
  }
}
