export function aiSettingsPage(headers) {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Private AI setup · Repair Companion</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#f2f6f8;color:#143e55;font:17px/1.6 system-ui,sans-serif}main{max-width:620px;margin:7vh auto;padding:32px;background:white;border:1px solid #cbdce5;border-radius:12px}h1{font-size:30px;line-height:1.2}p{margin:16px 0}.eyebrow{font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#536d7d}label{display:block;font-weight:650;margin:22px 0 8px}input{width:100%;font:inherit;padding:12px;border:1px solid #91a9b7;border-radius:5px}button{font:inherit;font-weight:600;cursor:pointer;padding:11px 18px;border-radius:5px;border:0;background:#104e70;color:white;margin:16px 8px 0 0}button:disabled{opacity:.55;cursor:default}a{color:#104e70}small{display:block;color:#536776;margin-top:14px}#status{padding:12px;background:#edf4f7;border-radius:5px}#message{white-space:pre-wrap}#remove{background:#fff;color:#8a2929;border:1px solid #c9b4b4}input:focus,button:focus,a:focus{outline:3px solid #e2bb46;outline-offset:3px}@media(max-width:660px){main{margin:20px 16px;padding:24px}}
</style></head><body><main><p class="eyebrow">Owner settings</p><h1>Connect AI once.</h1><p>Save your U-M GPT Toolkit key here. Photo review will use it automatically, including after you close the browser.</p><p id="status" role="status">Checking connection…</p>
<label for="key">U-M GPT Toolkit API key</label><input id="key" type="password" autocomplete="off" spellcheck="false" autocapitalize="none" maxlength="4096" placeholder="Paste your key here" aria-describedby="privacy">
<small id="privacy">Your key is encrypted on the backend and is never shown again. It is not saved in browser storage or source code.</small>
<button id="save" type="button" disabled>Save and connect</button><button id="remove" type="button" hidden>Remove saved key</button>
<p id="message" role="status" aria-live="polite"></p><small>Saving makes a small test request to U-M GPT Toolkit. Tests and photo reviews use your Toolkit quota and may incur charges.</small><p><a href="/contractor-hub/#prepare">Return to Repair Companion →</a></p></main>
<script nonce="${nonce}">
const key=document.getElementById('key'), save=document.getElementById('save'), remove=document.getElementById('remove'), status=document.getElementById('status'), message=document.getElementById('message');
let busy=false;
function render(data){status.textContent=data.configured?'Connected. Photo review is ready.':'No AI key saved yet.';remove.hidden=!data.saved;}
function lock(value){busy=value;key.disabled=value;save.disabled=value||!key.value.trim();remove.disabled=value;}
key.addEventListener('input',()=>{save.disabled=busy||!key.value.trim();message.textContent='';});
async function call(method,body){const response=await fetch('/api/ai-settings',{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'same-origin'});const data=await response.json();if(!response.ok)throw Error(data.error||'Connection settings are unavailable.');return data;}
call('GET').then(render).catch(error=>{status.textContent='Connection status unavailable.';message.textContent=error.message;});
save.addEventListener('click',async()=>{if(busy||!key.value.trim())return;const value=key.value.trim();lock(true);key.value='';message.textContent='Checking your key and saving the encrypted connection…';try{render(await call('POST',{key:value}));message.textContent='Saved. You only need to return here to replace or remove the key.';}catch(error){message.textContent=error.message;}finally{lock(false);}});
remove.addEventListener('click',async()=>{if(busy||!confirm('Remove the saved AI key? Photo review will stop until a new key is added.'))return;lock(true);key.value='';try{render(await call('DELETE'));message.textContent='Saved key removed.';}catch(error){message.textContent=error.message;}finally{lock(false);}});
window.addEventListener('pagehide',()=>{key.value='';});
</script></body></html>`, {headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`}});
}
