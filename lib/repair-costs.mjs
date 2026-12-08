const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const categories=['General','Electrical','Plumbing','Heating and cooling','Other'];
export function validCost(input,today=new Date().toISOString().slice(0,10)){
 if(!input||!uuid.test(input.id||'')||typeof input.repairId!=='string'||input.repairId.length<1||input.repairId.length>120||typeof input.repairName!=='string'||!input.repairName.trim()||input.repairName.length>120||!categories.includes(input.category)||typeof input.amount!=='number'||!Number.isFinite(input.amount)||input.amount<=0||input.amount>100000000||Math.abs(input.amount*100-Math.round(input.amount*100))>0.00001||typeof input.shareWithResearch!=='boolean')return false;
 const day=input.completedOn;
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>today||day<'1900-01-01')return false;
 const time=Date.parse(day+'T00:00:00Z');return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===day;
}
export async function repairCosts(request,data){
 const owner=request.headers.get('oai-authenticated-user-id');
 if(!owner||!request.headers.get('oai-authenticated-user-email'))return reply({error:'Sign in to record your actual costs.'},401);
 if(!data)return reply({error:'Cost storage is unavailable. Try again.'},503);
 const url=new URL(request.url),scope={owner_id:'eq.'+owner};
 try{
  if(request.method==='GET')return reply({records:await data('repair_cost_reports',{...scope,select:'id,repair_id,repair_name,category,amount,completed_on,share_with_research,consented_at',order:'completed_on.desc,updated_at.desc',limit:1000})});
  if(!['POST','PATCH','DELETE'].includes(request.method))return reply({error:'Use the actual cost form.'},405);
  if(request.headers.get('origin')!==url.origin)return reply({error:'Save costs from this website.'},403);
  if(request.method==='DELETE'){
   const id=url.searchParams.get('id');if(!uuid.test(id||''))return reply({error:'Choose a saved cost.'},400);
   await data('repair_cost_reports',{...scope,id:'eq.'+id},{method:'DELETE'});return reply({deleted:true});
  }
  if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Use the actual cost form.'},415);
  const raw=await request.text();if(raw.length>5000)return reply({error:'This cost record is too large.'},413);
  let input;try{input=JSON.parse(raw);}catch{return reply({error:'Check your cost details.'},400);}
  const now=new Date().toISOString();
  if(request.method==='PATCH'){
   if(!uuid.test(input?.id||'')||typeof input.shareWithResearch!=='boolean')return reply({error:'Choose a saved cost and a sharing preference.'},400);
   const records=await data('repair_cost_reports',{...scope,id:'eq.'+input.id},{method:'PATCH',body:{share_with_research:input.shareWithResearch,consented_at:input.shareWithResearch?now:null,updated_at:now},prefer:'return=representation'});
   return records?.length?reply({record:records[0]}):reply({error:'This cost record was not found in your account.'},404);
  }
  if(!validCost(input))return reply({error:'Choose a repair, enter the amount you paid, and use a valid completion date that is not in the future.'},400);
  const records=await data('repair_cost_reports',{on_conflict:'owner_id,id'},{method:'POST',body:{owner_id:owner,id:input.id,repair_id:input.repairId,repair_name:input.repairName.trim(),category:input.category,amount:input.amount,completed_on:input.completedOn,share_with_research:input.shareWithResearch,consented_at:input.shareWithResearch?now:null,updated_at:now},prefer:'resolution=merge-duplicates,return=representation'});
  return reply({record:records[0]},201);
 }catch{return reply({error:'Could not save or load costs. Your entries are still on this page. Try again.'},503);}
}
export async function costResearchSummary(request,data){
 if(request.method!=='GET')return reply({error:'Use GET.'},405);
 if(!data)return reply({error:'Research summaries are temporarily unavailable.'},503);
 try{return reply({minimumOwners:5,rows:await data('shared_repair_cost_summary',{select:'category,sample_size,owner_count,median_cost_usd,lower_quartile_usd,upper_quartile_usd',order:'category.asc'})});}
 catch{return reply({error:'Research summaries are temporarily unavailable.'},503);}
}
