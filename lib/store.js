// Хранилище: Upstash Redis через REST (переменные появляются после подключения
// Upstash в Vercel Marketplace). Без них — память процесса, только для проверки.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const persistent = Boolean(URL_ && TOKEN);

const mem = globalThis.__bebiaMem || (globalThis.__bebiaMem = { kv: new Map(), lists: new Map() });

async function redis(cmd) {
  const res = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

export async function get(key) {
  if (persistent) return redis(['GET', key]);
  return mem.kv.has(key) ? mem.kv.get(key) : null;
}

export async function set(key, value, { nx = false, ex } = {}) {
  if (persistent) {
    const cmd = ['SET', key, value];
    if (nx) cmd.push('NX');
    if (ex) cmd.push('EX', String(ex));
    return redis(cmd);
  }
  if (nx && mem.kv.has(key)) return null;
  mem.kv.set(key, String(value));
  return 'OK';
}

export async function incrby(key, n) {
  if (persistent) return redis(['INCRBY', key, String(n)]);
  const v = Number(mem.kv.get(key) || 0) + Number(n);
  mem.kv.set(key, String(v));
  return v;
}

export async function lpush(key, value, keep = 50) {
  if (persistent) {
    await redis(['LPUSH', key, value]);
    return redis(['LTRIM', key, '0', String(keep - 1)]);
  }
  const l = mem.lists.get(key) || [];
  l.unshift(value);
  mem.lists.set(key, l.slice(0, keep));
}

export async function lrange(key, start, stop) {
  if (persistent) return redis(['LRANGE', key, String(start), String(stop)]);
  return (mem.lists.get(key) || []).slice(start, stop + 1);
}

export async function lpop(key) {
  if (persistent) return redis(['LPOP', key]);
  const l = mem.lists.get(key) || [];
  const v = l.shift();
  mem.lists.set(key, l);
  return v ?? null;
}

export async function del(key) {
  if (persistent) return redis(['DEL', key]);
  mem.kv.delete(key); mem.lists.delete(key);
}
