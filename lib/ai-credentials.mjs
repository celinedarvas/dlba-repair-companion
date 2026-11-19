const encoder = new TextEncoder();
const aad = encoder.encode('dlba-repair-companion:umgpt:v1');
const from64 = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
const to64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));

async function wrappingKey(env) {
  const bytes = from64(env.AI_CREDENTIAL_ENCRYPTION_KEY || '');
  if (bytes.length !== 32) throw new Error('Credential storage unavailable');
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function savedCredential(env) {
  if (!env.DB || !env.AI_CREDENTIAL_ENCRYPTION_KEY) return null;
  return env.DB.prepare('SELECT ciphertext, iv, updated_at FROM ai_credentials WHERE id = ?').bind('umgpt').first();
}

export async function readAiKey(env) {
  const record = await savedCredential(env);
  if (record) {
    const plaintext = await crypto.subtle.decrypt({name:'AES-GCM', iv:from64(record.iv), additionalData:aad}, await wrappingKey(env), from64(record.ciphertext));
    return new TextDecoder().decode(plaintext);
  }
  return env.AI_API_KEY || env.UMGPT_API_KEY || null;
}

export async function saveAiKey(env, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:aad}, await wrappingKey(env), encoder.encode(value));
  await env.DB.prepare('INSERT INTO ai_credentials (id, ciphertext, iv, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ciphertext = excluded.ciphertext, iv = excluded.iv, updated_at = excluded.updated_at')
    .bind('umgpt', to64(ciphertext), to64(iv), new Date().toISOString()).run();
}

export async function deleteAiKey(env) {
  await env.DB.prepare('DELETE FROM ai_credentials WHERE id = ?').bind('umgpt').run();
}
