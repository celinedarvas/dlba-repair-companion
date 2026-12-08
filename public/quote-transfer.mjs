const prefix='dlba-quote-transfer-';
export const quoteTransferLifetime=30*60*1000;
const validScope=scope=>scope==='guest'||/^[a-f0-9]{64}$/i.test(scope||'');
export function storeQuoteTransfer(quote,scope,storage,now=Date.now(),id=crypto.randomUUID()){
 if(!validScope(scope)||typeof quote?.text!=='string'||!quote.text.trim()||quote.text.length>40000||typeof quote.title!=='string'||quote.title.length>250||!/^[a-f0-9-]{36}$/i.test(id))throw Error('Could not prepare this quote. Try again from the quote review.');
 for(let i=storage.length-1;i>=0;i--){const key=storage.key(i);if(key?.startsWith(prefix)){try{const value=JSON.parse(storage.getItem(key));if(now-value.created>quoteTransferLifetime)storage.removeItem(key)}catch{storage.removeItem(key)}}}
 storage.setItem(prefix+id,JSON.stringify({title:quote.title,text:quote.text,scope,created:now}));
 return '/my-budget/?'+new URLSearchParams({quoteDraft:id})+'#quote-price';
}
export function readQuoteTransfer(id,scope,storage,now=Date.now()){
 if(!validScope(scope)||!/^[a-f0-9-]{36}$/i.test(id||''))return null;
 try{const value=JSON.parse(storage.getItem(prefix+id)||'null');if(!value||value.scope!==scope||!Number.isFinite(value.created)||now<value.created||now-value.created>quoteTransferLifetime||typeof value.text!=='string'||!value.text.trim()||value.text.length>40000||typeof value.title!=='string'||value.title.length>250)return null;return {title:value.title,text:value.text};}catch{return null;}
}
export async function prepareQuoteTransfer(quote,{fetcher=fetch,storage=sessionStorage}={}){
 const response=await fetcher('/api/owner-plan',{cache:'no-store',signal:AbortSignal.timeout(15000)});
 let scope;if(response.status===401)scope='guest';else{const data=await response.json();if(!response.ok||!validScope(data.scope))throw Error('Could not open My Budget. Your quote is still here. Try again.');scope=data.scope;}
 return storeQuoteTransfer(quote,scope,storage);
}
