const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function privacyAccess(request,env) {
 const id=request.headers.get('oai-authenticated-user-id');
 const email=request.headers.get('oai-authenticated-user-email');
 const signedIn=Boolean(id&&email);
 const admin=signedIn&&Boolean(env.DLBA_PRIVACY_ADMIN_EMAIL)&&email.toLowerCase()===env.DLBA_PRIVACY_ADMIN_EMAIL.toLowerCase();
 if(!env.DB) return {signedIn,admin,role:'public',status:'unavailable',ownerAccess:false};
 await env.DB.prepare(`CREATE TABLE IF NOT EXISTS dlba_access (owner_id TEXT PRIMARY KEY,email TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created INTEGER NOT NULL)`).run();
 const row=signedIn?await env.DB.prepare('SELECT status FROM dlba_access WHERE owner_id = ?').bind(id).first():null;
 return {signedIn,admin,role:admin?'administrator':row?.status==='approved'?'homeowner':'public',status:row?.status??'not_requested',ownerAccess:admin||row?.status==='approved'};
}
export async function privacyEndpoint(request,env){
 try{
  const access=await privacyAccess(request,env);
  if(request.method==='GET'){
   const body={...access};
   if(access.admin)body.requests=(await env.DB.prepare('SELECT owner_id,email,status FROM dlba_access ORDER BY created DESC LIMIT 200').all()).results;
   return reply(body);
  }
  if(request.method!=='POST')return reply({error:'Use GET or POST.'},405);
  if(!access.signedIn)return reply({error:'Sign in to request owner access.'},401);
  if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Use the access form on this site.'},403);
  const raw=await request.text();if(raw.length>2000)return reply({error:'Request too large.'},413);
  let input;try{input=JSON.parse(raw);}catch{return reply({error:'Check your request.'},400);}
  if(input.action==='request'){
   if(input.confirmOwner!==true)return reply({error:'Confirm that you own a DLBA property.'},400);
   await env.DB.prepare("INSERT INTO dlba_access(owner_id,email,status,created) VALUES (?,?,'pending',?) ON CONFLICT(owner_id) DO UPDATE SET status='pending',created=excluded.created WHERE dlba_access.status='denied'").bind(request.headers.get('oai-authenticated-user-id'),request.headers.get('oai-authenticated-user-email'),Date.now()).run();
   return reply({saved:true,status:access.status==='approved'?'approved':'pending'});
  }
  if(!access.admin)return reply({error:'Only the prototype administrator can approve access.'},403);
  if(!['approved','denied'].includes(input.status)||typeof input.ownerId!=='string'||input.ownerId.length>200)return reply({error:'Choose an account and access decision.'},400);
  await env.DB.prepare('UPDATE dlba_access SET status = ? WHERE owner_id = ?').bind(input.status,input.ownerId).run();
  return reply({saved:true});
 }catch{return reply({error:'Access settings are temporarily unavailable. Private information remains protected.'},503);}
}
