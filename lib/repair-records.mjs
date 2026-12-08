import {ownerStorage} from './owner-storage.mjs';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const photo=/^(electrical|plumbing|heating-cooling|roof|walls|whole-house)_[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(jpg|png|webp)$/;
const trades=['Electrical','Plumbing','Heating and cooling'];
const string=(value,max)=>typeof value==='string'&&value.length<=max;
function normalized(body){
 if(!uuid.test(body?.id||'')||!string(body.name,100)||!body.name.trim()||!trades.includes(body.trade)||!string(body.notes??'',4000)||!string(body.message??'',12000))return null;
 const photos=body.photoIds??[];
 if(!Array.isArray(photos)||photos.length>10||photos.some(id=>typeof id!=='string'||!photo.test(id))||new Set(photos).size!==photos.length)return null;
 const versions=body.versions??[];
 if(!Array.isArray(versions)||versions.length>50||versions.some(v=>!string(v?.text,40000)||!v.text.trim()||!string(v.title??'',100)||!string(v.added??'',40)))return null;
 return {id:body.id.toLowerCase(),name:body.name.trim(),trade:body.trade,notes:body.notes??'',message:body.message??'',photoIds:photos,versions:versions.map(v=>({text:v.text,title:v.title??'',added:v.added??new Date().toISOString()}))};
}
const unpack=row=>({id:row.id,name:row.name,trade:row.trade,notes:row.notes,message:row.message,photoIds:Array.isArray(row.photo_ids)?row.photo_ids:JSON.parse(row.photo_ids),versions:Array.isArray(row.versions)?row.versions:JSON.parse(row.versions),updated:row.updated,storage:'account'});
/** @param {Request} request @param {any} env @param {((resource:string,query:any,options?:any)=>Promise<any>) | null} data */
export async function repairRecords(request,env,data=null){
 const owner=request.headers.get('oai-authenticated-user-id');
 if(!owner||!request.headers.get('oai-authenticated-user-email'))return reply({error:'Sign in to save and open your repair records.'},401);
 if(!env.DB&&!data)return reply({error:'Saved repairs are temporarily unavailable.'},503);
 const url=new URL(request.url);
 if(!['GET','POST'].includes(request.method))return reply({error:'Use GET or POST.'},405);
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return reply({error:'Save your repair from Repair Companion.'},403);
 try{
  const cloud=data?ownerStorage(data,owner,env.DB):null;
  if(request.method==='GET'){
   if(cloud)return reply({repairs:(await cloud.listRepairs()).map(unpack)});
   const rows=await env.DB.prepare('SELECT * FROM repair_records WHERE owner_id = ? ORDER BY updated DESC').bind(owner).all();
   return reply({repairs:(rows.results??[]).map(unpack)});
  }
  if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Send a JSON repair record.'},415);
  if(Number(request.headers.get('content-length'))>2_100_000)return reply({error:'This record is too large.'},413);
  const raw=await request.text();if(raw.length>2_100_000)return reply({error:'This record is too large.'},413);
  let body;try{body=JSON.parse(raw);}catch{return reply({error:'This repair could not be read.'},400);}
  const record=normalized(body);if(!record)return reply({error:'Check the repair name, notes, and attached photos.'},400);
  const now=new Date().toISOString();
  if(url.pathname.endsWith('/quotes')){
   const quote=body.quote;
   if(!string(quote?.text,40000)||!quote.text.trim()||!string(quote.title??'',100))return reply({error:'Add a quote and a short version name.'},400);
   const version={text:quote.text.trim(),title:(quote.title??'').trim(),added:now};
   if(record.versions.some(v=>v.text.trim()===version.text))return reply({error:'This quote is already saved.'},409);
   if(record.versions.length>=50)return reply({error:'This repair already has 50 saved quote versions.'},400);
   if(cloud){const result=await cloud.saveRepair(record,version);return result.conflict?reply({error:'This quote is already saved, or this repair has reached its version limit.'},409):reply({repair:unpack(result.record)},201);}
   const result=await env.DB.prepare("INSERT INTO repair_records (owner_id,id,name,trade,notes,message,photo_ids,versions,updated) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,id) DO UPDATE SET versions = json_insert(repair_records.versions, '$[#]', json(?)), updated = excluded.updated WHERE json_array_length(repair_records.versions) < 50 AND NOT EXISTS (SELECT 1 FROM json_each(repair_records.versions) WHERE json_extract(value, '$.text') = ?)")
    .bind(owner,record.id,record.name,record.trade,record.notes,record.message,JSON.stringify(record.photoIds),JSON.stringify([...record.versions,version]),now,JSON.stringify(version),version.text).run();
   if(result.meta?.changes===0)return reply({error:'This quote is already saved, or this repair has reached its version limit.'},409);
  }else{
   if(cloud){const result=await cloud.saveRepair(record);return reply({repair:unpack(result.record)},201);}
   await env.DB.prepare('INSERT INTO repair_records (owner_id,id,name,trade,notes,message,photo_ids,versions,updated) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,id) DO UPDATE SET name=excluded.name, trade=excluded.trade, notes=excluded.notes, message=excluded.message, photo_ids=excluded.photo_ids, updated=excluded.updated')
    .bind(owner,record.id,record.name,record.trade,record.notes,record.message,JSON.stringify(record.photoIds),JSON.stringify(record.versions),now).run();
  }
  const row=await env.DB.prepare('SELECT * FROM repair_records WHERE owner_id = ? AND id = ?').bind(owner,record.id).first();
  return reply({repair:unpack(row)},201);
 }catch{return reply({error:'Your repair could not be saved or loaded. Please try again. Nothing in your draft has been cleared.'},503);}
}
