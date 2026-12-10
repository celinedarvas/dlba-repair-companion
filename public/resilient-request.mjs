/** Bounded JSON requests: a slow optional service must not lock the UI.
 * @param {string} url
 * @param {RequestInit & {timeoutMs?: number, fetcher?: typeof fetch}} [options]
 */
export async function requestJson(url,{timeoutMs=12000,fetcher=globalThis.fetch,...options}={}){
 const controller=new AbortController();
 let timer;
 try{
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('The request took too long. Try again.'));},timeoutMs);});
  return await Promise.race([(async()=>{
   const response=await fetcher(url,{...options,signal:controller.signal});
   if(!response.ok){const error=new Error(response.status===429?'Too many requests. Wait a moment, then try again.':'Couldn’t load this information. Try again.');error.status=response.status;throw error;}
   try{return await response.json();}catch{throw new Error('The response couldn’t be read. Try again.');}
  })(),timeout]);
 }finally{clearTimeout(timer);}
}
export function uniqueListings(...groups){
 const result=new Map();
 for(const group of groups)for(const item of Array.isArray(group)?group:[]){
  if(!item||typeof item.name!=='string'||!Array.isArray(item.trades))continue;
  result.set(item.id||item.name,{...item,trades:item.trades.filter(t=>typeof t==='string'),coords:Array.isArray(item.coords)&&item.coords.length===2&&item.coords.every(Number.isFinite)?item.coords:undefined});
 }
 return [...result.values()];
}
