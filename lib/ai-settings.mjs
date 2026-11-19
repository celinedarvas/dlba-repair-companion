import {readAiKey, savedCredential, saveAiKey, deleteAiKey} from './ai-credentials.mjs';
import {aiSettingsPage} from './ai-settings-page.mjs';

const headers = {'Cache-Control':'no-store', 'Pragma':'no-cache', 'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff'};
const json = (value, status=200) => Response.json(value, {status, headers});
function isOwner(request, env) {
  const email = request.headers.get('oai-authenticated-user-email');
  return Boolean(request.headers.get('oai-authenticated-user-id') && env.AI_SETUP_OWNER_EMAIL && email?.toLowerCase() === env.AI_SETUP_OWNER_EMAIL.toLowerCase());
}

export async function aiSettings(request, env, fetcher=fetch) {
  const page = new URL(request.url).pathname === '/settings/ai';
  if (!isOwner(request, env)) return page
    ? new Response('This setup page is available only to the signed-in site owner.', {status:403, headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}})
    : json({error:'Only the signed-in site owner can manage this connection.'},403);
  if (page) return request.method === 'GET' ? aiSettingsPage(headers) : json({error:'Use GET.'},405);
  if (!['GET','POST','DELETE'].includes(request.method)) return json({error:'Method not allowed.'},405);
  if (request.method !== 'GET' && request.headers.get('origin') !== new URL(request.url).origin) return json({error:'Open the private setup page to make this change.'},403);
  if (!env.DB || !env.AI_CREDENTIAL_ENCRYPTION_KEY) return json({error:'Private connection settings are temporarily unavailable.'},503);
  try {
    if (request.method === 'GET') {
      const record = await savedCredential(env);
      return json({configured:Boolean(await readAiKey(env)), saved:Boolean(record), updatedAt:record?.updated_at || null});
    }
    if (request.method === 'DELETE') {
      await deleteAiKey(env);
      return json({configured:Boolean(env.AI_API_KEY || env.UMGPT_API_KEY), saved:false});
    }
    if (!request.headers.get('content-type')?.includes('application/json')) return json({error:'Send JSON.'},415);
    if (Number(request.headers.get('content-length')) > 6000) return json({error:'The key is too long.'},413);
    const raw = await request.text();
    if (raw.length > 6000) return json({error:'The key is too long.'},413);
    let body; try {body=JSON.parse(raw);} catch {return json({error:'The request could not be read.'},400);}
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    if (!key || key.length > 4096 || /[^\x21-\x7E]/.test(key)) return json({error:'Paste your Toolkit API key without spaces or line breaks.'},400);
    // A real, tiny completion checks key/model access. The public models endpoint cannot validate a key.
    const response = await fetcher('https://api.toolkit.umgpt.umich.edu/v1/chat/completions', {
      method:'POST', headers:{Authorization:`Bearer ${key}`, 'Content-Type':'application/json'}, signal:AbortSignal.timeout(15000),
      body:JSON.stringify({model:'gpt-4.1-mini', messages:[{role:'user',content:'Reply with OK.'}], max_tokens:8}),
    });
    if (!response.ok) {
      if (response.status===401 || response.status===403) return json({error:'Toolkit did not accept this key or its access. Copy an active Toolkit key and try again. Your previous connection has not changed.'},400);
      if (response.status===429) return json({error:'Toolkit reports a quota or rate limit. Check your key’s quota and try again. Your previous connection has not changed.'},429);
      return json({error:'Toolkit could not validate the connection. Try again later. Your previous connection has not changed.'},502);
    }
    const data = await response.json();
    if (data.choices?.[0]?.finish_reason !== 'stop' || !data.choices[0].message?.content?.trim()) return json({error:'Toolkit did not finish the connection test. Your previous connection has not changed.'},502);
    await saveAiKey(env, key);
    return json({configured:true, saved:true});
  } catch {
    return json({error:'The connection could not be completed. Try again later.'},502);
  }
}
