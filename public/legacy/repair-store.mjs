const storageKey = "dlba-repairs-v1";
let accountRepairs = [];
function browserRepairs() {
  try {const value=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(value)?value.map(item=>({...item,storage:'browser'})):[];}catch{return [];}
}
export function readRepairs() {
  const ids=new Set(accountRepairs.map(item=>item.id));
  return [...accountRepairs,...browserRepairs().filter(item=>!ids.has(item.id))].sort((a,b)=>(b.updated||'').localeCompare(a.updated||''));
}
async function api(path,body) {
  const response=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(15000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(!response.ok)throw Object.assign(new Error(data.error||'Saved repairs are unavailable.'),{status:response.status});
  return data;
}
export async function loadRepairs() {
  const data=await api('/api/repair-records');accountRepairs=data.repairs;return readRepairs();
}
function remember(repair) {
  accountRepairs=[repair,...accountRepairs.filter(item=>item.id!==repair.id)];
  window.dispatchEvent(new CustomEvent('repair-records-changed',{detail:{id:repair.id}}));
  return repair;
}
export async function saveRepair({id,name,trade,notes,message,photoIds}) {
  const previous=readRepairs().find(item=>item.id===id);
  const data=await api('/api/repair-records',{id:id||crypto.randomUUID(),name,trade,notes,message,photoIds:photoIds??previous?.photoIds??[],versions:previous?.versions??[]});
  return remember(data.repair);
}
export async function saveRepairBundle(record, uploadPhotos) {
  const photoIds=await uploadPhotos(record.id);
  return saveRepair({...record,photoIds});
}
export async function saveQuote(id,text,title,newRepair) {
  if(!text.trim())throw Error('Add the quote text before saving it.');
  const previous=readRepairs().find(item=>item.id===id);
  if(id&&!previous)throw Error('That repair is no longer available. Choose another repair.');
  const repair=previous??{id:crypto.randomUUID(),name:newRepair?.name?.trim(),trade:newRepair?.trade,notes:'',message:'',photoIds:[],versions:[]};
  if(!repair.name)throw Error('Enter a repair name to save this quote.');
  const data=await api('/api/repair-records/quotes',{...repair,quote:{text,title}});
  return remember(data.repair);
}

export function warrantyReminderDate(expiry) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry ?? "")) return "";
  const [year, month, day] = expiry.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 3, 1));
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export function quoteTotal(text) {
  const totals = [...text.matchAll(/^(?:\s*)(?:grand total|project estimate|total price|contract price|project total|total)(?:\s*)(?:[:–-]\s*)?\$([\d,]+(?:\.\d{1,2})?)\s*$/gim)];
  if (totals.length !== 1) return null;
  return Number(totals[0][1].replaceAll(",", ""));
}
