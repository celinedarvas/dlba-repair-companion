import {readSupabaseKey,savedSupabaseConnection,saveSupabaseKey} from './supabase-connection.mjs';
import {supabaseSettingsPage} from './supabase-settings-page.mjs';
const headers={'Cache-Control':'private, no-store','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Vary':'Cookie'};
const json=(value,status=200)=>Response.json(value,{status,headers});
export function isConnectionOwner(request,env){return Boolean(request.headers.get('oai-authenticated-user-id')&&env.AI_SETUP_OWNER_EMAIL&&request.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.AI_SETUP_OWNER_EMAIL.toLowerCase());}
export async function supabaseSettings(request,env,fetcher=fetch){
 const page=new URL(request.url).pathname==='/settings/supabase';
 if(!isConnectionOwner(request,env))return page?new Response('This connection page is available only to the signed-in site owner.',{status:403,headers}):json({error:'Only the site owner can manage this connection.'},403);
 if(page)return request.method==='GET'?supabaseSettingsPage(headers):json({error:'Use GET.'},405);
 if(!['GET','POST'].includes(request.method))return json({error:'Use GET or POST.'},405);
 if(!env.DB||!env.AI_CREDENTIAL_ENCRYPTION_KEY)return json({error:'Private connection storage is unavailable.'},503);
 try{
 if(request.method==='GET'){const row=await savedSupabaseConnection(env);return json({configured:Boolean(await readSupabaseKey(env)),saved:Boolean(row),updatedAt:row?.updated_at||null});}
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Use the setup form on this website.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Use the setup form.'},415);
 if(Number(request.headers.get('content-length'))>6000)return json({error:'This key is too long.'},413);
 const raw=await request.text();if(raw.length>6000)return json({error:'This key is too long.'},413);let body;try{body=JSON.parse(raw)}catch{return json({error:'This request could not be read.'},400)}
 const key=typeof body?.key==='string'?body.key.trim():'';
 if(!/^sb_secret_[A-Za-z0-9_-]{20,250}$/.test(key))return json({error:'Use the Secret key starting with sb_secret_, not the publishable key.'},400);
 const origin=new URL(env.SUPABASE_URL);if(origin.protocol!=='https:'||!/^[a-z0-9]+\.supabase\.co$/.test(origin.hostname)||origin.username||origin.password)throw Error('Invalid project URL');
 const tables=[['contractor_listings','id'],['home_manual_records','id'],['rehab_cost_summary','approach'],['owner_plans','owner_id'],['repair_records','id'],['repair_cost_reports','id']];
 const results=await Promise.all(tables.map(async([table,column])=>{const r=await fetcher(new URL('/rest/v1/'+table+'?select='+column+'&limit=1',origin),{headers:{apikey:key},signal:AbortSignal.timeout(12000)});await r.body?.cancel();return {table,status:r.status};}));
 const denied=results.some(r=>r.status===401||r.status===403);if(denied)return json({error:'Supabase did not accept this key or its access. Use a secret key from the same project as your DLBA tables. Your previous connection has not changed.'},400);
 const failed=results.filter(r=>r.status!==200);if(failed.length)return json({error:'Could not read these required tables: '+failed.map(r=>r.table).join(', ')+'. Check that this is your DLBA Supabase project. Your previous connection has not changed.'},400);
 const bucket=await fetcher(new URL('/storage/v1/bucket/repair-photos',origin),{headers:{apikey:key},signal:AbortSignal.timeout(12000)});
 let photos=false;if(bucket.ok){const info=await bucket.json();if(info.public!==false)return json({error:'The repair-photos bucket must be private before connecting homeowner photos. In Supabase Storage, set this bucket to private, then try again.'},400);photos=true;}else{await bucket.body?.cancel();}
 await saveSupabaseKey(env,key);return json({configured:true,saved:true,photos,warning:photos?null:'The three tables connected. Photo storage still needs a private bucket named repair-photos.'});
 }catch{return json({error:'Could not complete the connection test. Try again. Your previous saved connection has not been replaced.'},503)}
}
