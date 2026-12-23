// Tiny key-value store: Upstash Redis (REST) when configured, else in-memory.
// shortcut: in-memory mode loses data between serverless cold starts; add Upstash Redis
// from the Vercel Marketplace (sets KV_REST_API_URL / KV_REST_API_TOKEN) for real use.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const mem = globalThis.__bpMem ??= new Map();
// The Redis database is shared with another project (enkaji-play), so every BebaPoa key lives under bp:.
const P = 'bp:';

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error(`store ${cmd[0]} failed: ${r.status}`);
  return (await r.json()).result;
}

export const persistent = Boolean(URL_ && TOKEN);

export async function get(key) {
  if (!persistent) return mem.has(key) ? structuredClone(mem.get(key)) : null;
  const v = await redis(['GET', P + key]);
  return v == null ? null : JSON.parse(v);
}

export async function set(key, value) {
  if (!persistent) return void mem.set(key, structuredClone(value));
  await redis(['SET', P + key, JSON.stringify(value)]);
}

export async function push(listKey, value) {
  if (!persistent) return void mem.set(listKey, [value, ...(mem.get(listKey) || [])].slice(0, 500));
  await redis(['LPUSH', P + listKey, value]);
  await redis(['LTRIM', P + listKey, 0, 499]);
}

export async function list(listKey) {
  if (!persistent) return [...(mem.get(listKey) || [])];
  return (await redis(['LRANGE', P + listKey, 0, 199])) || [];
}
