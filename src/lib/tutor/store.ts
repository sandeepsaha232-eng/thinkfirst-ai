import { randomBytes } from 'node:crypto'

export interface RunStore {
  get(key: string): Promise<string | null>
  create(key: string, value: string, seconds: number): Promise<boolean>
  replace(key: string, before: string, after: string): Promise<boolean>
  limit(key: string, max: number, seconds: number): Promise<boolean>
}

const compareAndSet = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL')
return 1
`
const rateLimit = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
if count <= tonumber(ARGV[2]) then return 1 end
return 0
`

export function redisStore(url: string, token: string, fetcher: typeof fetch = fetch): RunStore {
  async function redis(command: (string | number)[]) {
    const response = await fetcher(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    })
    if (!response.ok) throw new Error('Session storage unavailable')
    const data = await response.json()
    if (!Object.hasOwn(data, 'result') || data.error) throw new Error('Session storage unavailable')
    return data.result
  }
  return {
    get: async key => redis(['GET', key]),
    create: async (key, value, seconds) => (await redis(['SET', key, value, 'NX', 'EX', seconds])) === 'OK',
    replace: async (key, before, after) => (await redis(['EVAL', compareAndSet, 1, key, before, after])) === 1,
    limit: async (key, max, seconds) => (await redis(['EVAL', rateLimit, 1, key, seconds, max])) === 1,
  }
}

export function memoryStore(now = Date.now): RunStore {
  const entries = new Map<string, {value: string; expires: number}>()
  function get(key: string) {
    const entry = entries.get(key)
    if (entry && entry.expires > now()) return entry
    entries.delete(key)
  }
  function put(key: string, value: string, seconds: number) {
    if (entries.size >= 5000) {
      for (const existing of entries.keys()) get(existing)
      if (entries.size >= 5000 && !entries.has(key)) throw new Error('Session storage capacity reached')
    }
    entries.set(key, { value, expires: now() + seconds * 1000 })
  }
  return {
    get: async key => get(key)?.value ?? null,
    create: async (key, value, seconds) => {
      if (get(key)) return false
      put(key, value, seconds)
      return true
    },
    replace: async (key, before, after) => {
      const entry = get(key)
      if (!entry || entry.value !== before) return false
      entry.value = after
      return true
    },
    limit: async (key, max, seconds) => {
      const entry = get(key)
      if (!entry) {
        put(key, '1', seconds)
        return true
      }
      const count = Number(entry.value) + 1
      entry.value = String(count)
      return count <= max
    },
  }
}

let local: { store: RunStore; secret: string } | undefined
export function runtimeStore(env = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN
  if (url || token || env.NODE_ENV === 'production') {
    const endpoint = url && new URL(url)
    if (!endpoint || endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.upstash.io')
      || endpoint.username || endpoint.password || !token || /\s/u.test(token)) {
      throw new Error('Configure a shared session store')
    }
    return { store: redisStore(endpoint.origin, token), secret: token }
  }

  local ??= { store: memoryStore(), secret: randomBytes(32).toString('base64url') }
  return local
}
