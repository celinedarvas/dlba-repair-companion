import {contractorReferences} from "./contractor-references.mjs";
const cookieName='__Host-dlba_owner';
const reply=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff',...headers}});
export const DEMO_OWNER={id:'DLBA-DEMO-2026',address:'123 Demo Street, Detroit, MI 48200'};
export const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),byte=>byte.toString(16).padStart(2,'0')).join('');
const addressKey=value=>value.trim().toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ');
async function setup(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS dlba_owner_credentials (code_hash TEXT PRIMARY KEY,owner_id TEXT NOT NULL,address_hash TEXT NOT NULL,revoked INTEGER NOT NULL DEFAULT 0)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS dlba_owner_sessions (token_hash TEXT PRIMARY KEY,owner_id TEXT NOT NULL,kind TEXT NOT NULL,expires INTEGER NOT NULL)').run();
}
export async function ownerSession(request,env){
 const token=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 if(!token||!/^[a-f0-9]{64}$/.test(token)||!env.DB)return null;
 await setup(env.DB);
 const session=await env.DB.prepare('SELECT owner_id,kind,expires FROM dlba_owner_sessions WHERE token_hash = ? AND expires > ?').bind(await hash(token),Date.now()).first();
 if(!session)return null;
 if(session.kind==='owner'){
 const credential=await env.DB.prepare('SELECT owner_id FROM dlba_owner_credentials WHERE owner_id = ? AND revoked = 0').bind(session.owner_id).first();
 if(!credential)return null;
 }
 return session;
}
export async function ownerLogin(request,env){
 if(!env.DB)return reply({error:'Owner login is temporarily unavailable.'},503);
 try{
 await setup(env.DB);
 if(request.method==='GET'){const session=await ownerSession(request,env);return reply({loggedIn:Boolean(session),demo:session?.kind==='demo',...(session?{address:session.kind==='demo'?DEMO_OWNER.address:undefined}:{})});}
 if(!['POST','DELETE'].includes(request.method))return reply({error:'Use the owner login form.'},405);
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Use the login form on this site.'},403);
 if(request.method==='DELETE'){
 const token=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 if(token)await env.DB.prepare('DELETE FROM dlba_owner_sessions WHERE token_hash = ?').bind(await hash(token)).run();
 return reply({loggedIn:false},200,{'Set-Cookie':cookieName+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0'});
 }
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Use the owner login form.'},415);
 const raw=await request.text();if(raw.length>1500)return reply({error:'Check your owner ID and address.'},400);
 let input;try{input=JSON.parse(raw);}catch{return reply({error:'Check your owner ID and address.'},400);}
 if(typeof input.ownerId!=='string'||typeof input.address!=='string'||input.ownerId.length>150||input.address.length>250)return reply({error:'Enter your owner ID and property address.'},400);
 const code=input.ownerId.trim();const demo=code===DEMO_OWNER.id&&addressKey(input.address)===addressKey(DEMO_OWNER.address);
 let ownerId='sample-owner';
 if(!demo){
 // Live IDs are private, high-entropy credentials issued after purchase, never public parcel IDs.
 if(!/^DLBA-[A-Za-z0-9_-]{32,100}$/.test(code))return reply({error:'The owner ID and address do not match. For the class demo, use the sample details shown below.'},401);
 const credential=await env.DB.prepare('SELECT owner_id,address_hash FROM dlba_owner_credentials WHERE code_hash = ? AND revoked = 0').bind(await hash(code)).first();
 if(!credential||credential.address_hash!==await hash(addressKey(input.address)))return reply({error:'The owner ID and address do not match.'},401);
 ownerId=credential.owner_id;
 }
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('');
 await env.DB.prepare('DELETE FROM dlba_owner_sessions WHERE expires <= ?').bind(Date.now()).run();
 await env.DB.prepare('INSERT INTO dlba_owner_sessions(token_hash,owner_id,kind,expires) VALUES (?,?,?,?)').bind(await hash(token),ownerId,demo?'demo':'owner',Date.now()+3600000).run();
 return reply({loggedIn:true,demo},200,{'Set-Cookie':cookieName+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600'});
 }catch{return reply({error:'Owner login is temporarily unavailable. Try again.'},503);}
}
export async function withOwnerSession(request,env,session){
 if(session?.kind!=='owner')return request;
 const headers=new Headers(request.headers);
 headers.set('oai-authenticated-user-id','dlba-issued:'+session.owner_id);
 headers.set('oai-authenticated-user-email','owner@dlba-owner.invalid');
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS dlba_access (owner_id TEXT PRIMARY KEY,email TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created INTEGER NOT NULL)").run();
 await env.DB.prepare("INSERT INTO dlba_access(owner_id,email,status,created) VALUES (?,?,'approved',?) ON CONFLICT(owner_id) DO UPDATE SET status='approved'").bind('dlba-issued:'+session.owner_id,'owner@dlba-owner.invalid',Date.now()).run();
 return new Request(request,{headers});
}
export function demoOwnerResponse(request){
 const path=new URL(request.url).pathname;
 if(path==='/api/privacy-access')return reply({signedIn:true,admin:false,role:'demo_homeowner',status:'demo',ownerAccess:true,demo:true});
 if(path==='/api/contractor-references'){
 if(request.method!=='GET')return reply({error:'Sample owner mode does not post to the live directory.'},403);
 return reply({demo:true,ownerAccess:true,listings:[],ratings:[{contractor:'2485431190|Electrical',average:4,count:1}],references:[{id:'sample-review',contractor:'2485431190|Electrical',neighborhood:'Sample neighborhood',work:'Sample review: Kitchen sink drain repair.\nFeedback: The contractor explained the work before starting.',rating:4,phone:'3135550142',canRemove:false,demo:true}]});
 }
 if(['/api/repair-records','/api/repair-records/quotes','/api/home-manual','/api/repair-photos'].includes(path)){
 if(request.method!=='GET')return reply({error:'This sample owner login is read-only. Sign in with your own account to save private work.'},403);
 if(path==='/api/home-manual')return reply({enabled:true,demo:true,records:[]});
 if(path==='/api/repair-records')return reply({demo:true,repairs:[]});
 return reply({demo:true,photos:[]});
 }
 return null;
}

// The directory accepts only the explicit purchase-issued login, never a legacy
// platform identity, administrator flag, or ownership of an old recommendation.
export async function ownerReferences(request,env){
 try{
  const session=await ownerSession(request,env);
  if(session?.kind==='demo')return demoOwnerResponse(request);
  const authenticated=await withOwnerSession(request,env,session);
  return await contractorReferences(authenticated,env.DB,{ownerAccess:session?.kind==='owner'});
 }catch{return reply({error:'Private recommendations are temporarily unavailable.'},503);}
}
