const encoder=new TextEncoder();
const aad=encoder.encode('dlba-property-owner-hub:supabase:v1');
const from64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
const to64=value=>btoa(String.fromCharCode(...new Uint8Array(value)));
async function wrappingKey(env){const bytes=from64(env.AI_CREDENTIAL_ENCRYPTION_KEY||'');if(bytes.length!==32)throw Error('Connection storage unavailable');return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);}
export async function savedSupabaseConnection(env){if(!env.DB)return null;return env.DB.prepare('SELECT ciphertext,iv,updated_at FROM ai_credentials WHERE id = ?').bind('supabase').first();}
export async function readSupabaseKey(env){const row=await savedSupabaseConnection(env);if(!row)return env.SUPABASE_SERVER_KEY||null;const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(row.iv),additionalData:aad},await wrappingKey(env),from64(row.ciphertext));return new TextDecoder().decode(raw);}
export async function saveSupabaseKey(env,key){const iv=crypto.getRandomValues(new Uint8Array(12));const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},await wrappingKey(env),encoder.encode(key));await env.DB.prepare('INSERT INTO ai_credentials (id,ciphertext,iv,updated_at) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET ciphertext=excluded.ciphertext,iv=excluded.iv,updated_at=excluded.updated_at').bind('supabase',to64(ciphertext),to64(iv),new Date().toISOString()).run();}
export async function supabaseEnvironment(env){return {...env,SUPABASE_SERVER_KEY:await readSupabaseKey(env)};}
