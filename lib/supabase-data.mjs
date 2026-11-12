export function supabaseData(env, fetcher = fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVER_KEY) return null;
  const origin = new URL(env.SUPABASE_URL);
  if (origin.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(origin.hostname) || origin.username || origin.password) {
    throw new Error("Invalid Supabase project URL");
  }
  const key = env.SUPABASE_SERVER_KEY;
  return async function request(resource, query, {method = "GET", body, prefer} = {}) {
    const url = new URL("/rest/v1/" + resource, origin);
    url.search = new URLSearchParams(query).toString();
    const response = await fetcher(url, {
      method,
      headers: {
        apikey: key,
        ...(key.startsWith("sb_secret_") ? {} : {Authorization: "Bearer " + key}),
        ...(body === undefined ? {} : {"Content-Type": "application/json"}),
        ...(prefer ? {Prefer: prefer} : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Supabase data request failed");
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  };
}
