const array=value=>Array.isArray(value)?value:JSON.parse(value||'[]');
export function ownerStorage(data,owner,legacy){
 const scope={owner_id:'eq.'+owner};
 async function getPlan(){
  let rows=await data('owner_plans',{...scope,select:'plan,updated',limit:1});
  const old=legacy?await legacy.prepare('SELECT plan,updated FROM owner_plans WHERE owner_id = ?').bind(owner).first():null;
  if(!old)return rows[0]||null;
  const payload={owner_id:owner,plan:JSON.parse(old.plan),updated:old.updated};
  if(!rows.length)await data('owner_plans',{on_conflict:'owner_id'},{method:'POST',body:payload,prefer:'resolution=ignore-duplicates'});
  else if(Date.parse(old.updated)>Date.parse(rows[0].updated))await data('owner_plans',{...scope,updated:'lt.'+old.updated},{method:'PATCH',body:{plan:payload.plan,updated:old.updated}});
  rows=await data('owner_plans',{...scope,select:'plan,updated',limit:1});return rows[0]||null;
 }
 async function savePlan(plan,updated){await data('owner_plans',{on_conflict:'owner_id'},{method:'POST',body:{owner_id:owner,plan,updated},prefer:'resolution=merge-duplicates'});}
 async function listRepairs(){
  let rows=await data('repair_records',{...scope,select:'*',order:'updated.desc',limit:1000});
  if(legacy){
   const old=await legacy.prepare('SELECT * FROM repair_records WHERE owner_id = ? ORDER BY updated DESC').bind(owner).all();
   const indexed=new Map(rows.map(r=>[r.id,r]));let changed=false;
   for(const r of old.results||[]){
    const current=indexed.get(r.id);
    if(!current){await data('rpc/save_owner_repair',{}, {method:'POST',body:{p_owner:owner,p_record:{...r,photoIds:array(r.photo_ids),versions:array(r.versions)},p_migration:true}});changed=true;}
    else if(Date.parse(r.updated)>Date.parse(current.updated)){await data('repair_records',{...scope,id:'eq.'+r.id,updated:'lt.'+r.updated},{method:'PATCH',body:{name:r.name,trade:r.trade,notes:r.notes,message:r.message,photo_ids:array(r.photo_ids),versions:array(r.versions),updated:r.updated}});changed=true;}
   }
   if(changed)rows=await data('repair_records',{...scope,select:'*',order:'updated.desc',limit:1000});
  }
  return rows;
 }
 async function saveRepair(record,quote=null){
  await listRepairs();
  return data('rpc/save_owner_repair',{}, {method:'POST',body:{p_owner:owner,p_record:record,p_quote:quote}});
 }
 return {getPlan,savePlan,listRepairs,saveRepair};
}
