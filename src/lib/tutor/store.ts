import { randomBytes } from 'node:crypto'
import type { Ratelimit } from '@upstash/ratelimit'
import type { Redis } from '@upstash/redis'

export interface RunStore {
  get(key: string): Promise<string | null>
  create(key: string, value: string, seconds: number): Promise<boolean>
  replace(key: string, before: string, after: string): Promise<boolean>
  reserve(key: string, current: string, lease: string, token: string, seconds: number): Promise<boolean>
  release(lease: string, token: string): Promise<void>
  limit(key: string, max: number, seconds: number): Promise<boolean>
}

const compareAndSet = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL')
return 1
`
const reserveCurrentRun = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
if redis.call('SET', KEYS[2], ARGV[2], 'NX', 'EX', tonumber(ARGV[3])) then return 1 end
return 0
`
const releaseOwnedLease = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0
`

export function redisStore(redis: Redis): RunStore {
  const limiters = new Map<string, Promise<Ratelimit>>()
  return {
    get: key => redis.get<string>(key),
    create: async (key, value, seconds) => (await redis.set(key, value, { nx: true, ex: seconds })) === 'OK',
    replace: async (key, before, after) => (await redis.eval<string[], number>(compareAndSet, [key], [before, after])) === 1,
    reserve: async (key, current, lease, token, seconds) =>
      (await redis.eval<[string, string, number], number>(reserveCurrentRun, [key, lease], [current, token, seconds])) === 1,
    release: async (lease, token) => { await redis.eval<string[], number>(releaseOwnedLease, [lease], [token]) },
    limit: async (key, max, seconds) => {
      const policy = `${max}:${seconds}`
      let limiter = limiters.get(policy)
      if (!limiter) {
        limiter = import('@upstash/ratelimit').then(({ Ratelimit }) => new Ratelimit({
          redis,
          limiter: Ratelimit.fixedWindow(max, `${seconds} s`),
          prefix: `thinkfirst:ratelimit:${policy}`,
          ephemeralCache: false,
          timeout: 0,
        }))
        limiters.set(policy, limiter)
      }
      return (await (await limiter).limit(key)).success
    },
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
    reserve: async (key, current, lease, token, seconds) => {
      if (get(key)?.value !== current || get(lease)) return false
      put(lease, token, seconds)
      return true
    },
    release: async (lease, token) => {
      if (get(lease)?.value === token) entries.delete(lease)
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
let shared: { store: Promise<RunStore>; secret: string; url: string } | undefined
export async function runtimeStore(env = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN
  if (url || token || env.NODE_ENV === 'production') {
    const endpoint = url && new URL(url)
    if (!endpoint || endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.upstash.io')
      || endpoint.username || endpoint.password || !token || /\s/u.test(token)) {
      throw new Error('Configure a shared session store')
    }
    if (shared?.url !== endpoint.origin || shared.secret !== token) {
      shared = {
        store: import('../redis.ts').then(({ createRedis }) => redisStore(createRedis(endpoint.origin, token))),
        secret: token,
        url: endpoint.origin,
      }
    }
    return { store: await shared.store, secret: token }
  }

  local ??= { store: memoryStore(), secret: randomBytes(32).toString('base64url') }
  return local
}
