import {ownerStorage} from './owner-storage.mjs';
import {validQuoteRef} from '../public/quote-budget.mjs';
import {sampleHousePlan} from './house-plan.mjs';
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
const num=(n,max=100000000)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
export function validPlan(p){return p&&num(p.available)&&num(p.buffer,30)&&num(p.sqft,3000)&&p.sqft>=700&&['A','B','C','D'].includes(p.grade)&&['East Side','West Side','Downtown'].includes(p.area)&&typeof p.sample==='boolean'&&Array.isArray(p.rows)&&p.rows.length<=100&&new Set(p.rows.map(r=>r.id)).size===p.rows.length&&p.rows.every(r=>typeof r.id==='string'&&r.id.length<=100&&typeof r.repair==='string'&&r.repair.length>0&&r.repair.length<=120&&typeof r.must==='boolean'&&(r.phase===undefined||[1,2,3].includes(r.phase))&&(r.quoteRef===undefined||validQuoteRef(r.quoteRef))&&num(r.low)&&num(r.high)&&r.high>=r.low&&(r.chosen===null||num(r.chosen))&&['Need a price','Cost matrix','My House estimate','Contractor quote','Store + labor','Owner estimate'].includes(r.source))&&Array.isArray(p.savedResources)&&p.savedResources.length<=200&&p.savedResources.every(s=>typeof s==='string'&&s.length<=250);}
/** @param {Request} request @param {any} env @param {((resource:string,query:any,options?:any)=>Promise<any>) | null} data */
export async function ownerPlan(request,env,data=null){
 const owner=request.headers.get('oai-authenticated-user-id');if(!owner||!request.headers.get('oai-authenticated-user-email'))return reply({error:'Sign in to save your private budget and resource list.'},401);
 if(!env.DB&&!data)return reply({error:'Plan storage is temporarily unavailable.'},503);
 try{const cloud=data?ownerStorage(data,owner,env.DB):null;if(request.method==='GET'){const row=cloud?await cloud.getPlan():await env.DB.prepare('SELECT plan,updated FROM owner_plans WHERE owner_id = ?').bind(owner).first();const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner));const scope=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');return reply({plan:row?(typeof row.plan==='string'?JSON.parse(row.plan):row.plan):null,updated:row?.updated,scope});}
 if(!['POST','PATCH'].includes(request.method))return reply({error:'Use GET, POST, or PATCH.'},405);
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Save from this website.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Use the budget form.'},415);
 const raw=await request.text();if(raw.length>100000)return reply({error:'This plan is too large.'},413);let p;try{p=JSON.parse(raw)}catch{return reply({error:'This plan could not be read.'},400)}
 if(request.method==='PATCH'){
  if(!p||Object.keys(p).length!==1||!Array.isArray(p.savedResources)||p.savedResources.length>200||!p.savedResources.every(s=>typeof s==='string'&&s.length>0&&s.length<=250))return reply({error:'Check your saved resources.'},400);
  const row=cloud?await cloud.getPlan():await env.DB.prepare('SELECT plan FROM owner_plans WHERE owner_id = ?').bind(owner).first();
  const existing=row?(typeof row.plan==='string'?JSON.parse(row.plan):row.plan):sampleHousePlan();
  p={...existing,savedResources:[...new Set(p.savedResources)]};
 }
 if(!validPlan(p))return reply({error:'Check the repair names, prices, property size, and buffer.'},400);
 const updated=new Date().toISOString();if(cloud)await cloud.savePlan(p,updated);else await env.DB.prepare('INSERT INTO owner_plans(owner_id,plan,updated) VALUES (?,?,?) ON CONFLICT(owner_id) DO UPDATE SET plan=excluded.plan,updated=excluded.updated').bind(owner,JSON.stringify(p),updated).run();return reply({saved:true,updated});
 }catch{return reply({error:'Could not save or load your plan. Your edits are still on this page.'},503)}
}
