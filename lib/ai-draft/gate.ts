import { createHash, randomUUID } from 'node:crypto'
import { isIP } from 'node:net'
import { Redis } from '@upstash/redis'
import type { DraftLimit } from '.'

export const DAILY_GLOBAL_LIMIT = 100
export const DAILY_VISITOR_LIMIT = 3
export const MONTHLY_BUDGET_CENTS = 800
export const ENABLED_KEY = 'ai-draft:enabled'

export type DraftEvent = 'blocked' | 'success' | 'invalid-output' | 'provider-failure'

const DAY = 24 * 60 * 60

export type Admission = { visitor: string; ticket: string }

const ADMIT = `
if redis.call('GET', KEYS[1]) ~= '1' then return 'disabled' end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[7]) then return 'already-used' end
if tonumber(redis.call('GET', KEYS[3]) or '0') >= tonumber(ARGV[1]) then return 'capacity' end
if tonumber(redis.call('GET', KEYS[4]) or '0') + tonumber(ARGV[2]) > tonumber(ARGV[3]) then return 'budget' end
if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], ARGV[4]) end
redis.call('INCR', KEYS[3])
redis.call('EXPIRE', KEYS[3], ARGV[5])
redis.call('INCRBY', KEYS[4], ARGV[2])
redis.call('EXPIRE', KEYS[4], ARGV[6])
local ttl = redis.call('PTTL', KEYS[2])
if ttl > 0 then redis.call('SET', KEYS[5], '1', 'PX', ttl) end
return 'ok'
`

const RELEASE = `
if redis.call('DEL', KEYS[2]) == 0 then return 0 end
if tonumber(redis.call('GET', KEYS[1]) or '0') > 1 then return redis.call('DECR', KEYS[1]) end
return redis.call('DEL', KEYS[1])
`

export async function admit(
  clientIp: string | null,
  reserveCents: number,
): Promise<DraftLimit | Admission> {
  const visitor = visitorKey(clientIp)
  if (!visitor) {
    console.error('ai-draft: no valid client address or IP_HASH_SALT')
    return 'disabled'
  }
  const ticket = `${visitor}:ticket:${randomUUID()}`
  const { day, month } = periods()
  try {
    const result = await Redis.fromEnv().eval<string[], string>(
      ADMIT,
      [ENABLED_KEY, visitor, `ai-draft:day:${day}`, `ai-draft:reserved:${month}`, ticket],
      [
        String(DAILY_GLOBAL_LIMIT),
        String(reserveCents),
        String(MONTHLY_BUDGET_CENTS),
        String(DAY),
        String(2 * DAY),
        String(40 * DAY),
        String(DAILY_VISITOR_LIMIT),
      ],
    )
    return result === 'ok' ? { visitor, ticket } : isLimit(result) ? result : 'disabled'
  } catch (err) {
    console.error('ai-draft: admission failed', err)
    return 'disabled'
  }
}

export async function release({ visitor, ticket }: Admission) {
  try {
    await Redis.fromEnv().eval<string[], number>(RELEASE, [visitor, ticket], [])
  } catch (err) {
    console.error('ai-draft: release failed', err)
  }
}

export async function record(event: DraftEvent, inputTokens = 0, outputTokens = 0) {
  const key = `ai-draft:stats:${periods().month}`
  try {
    await Redis.fromEnv()
      .pipeline()
      .hincrby(key, event, 1)
      .hincrby(key, 'input-tokens', inputTokens)
      .hincrby(key, 'output-tokens', outputTokens)
      .expire(key, 400 * DAY)
      .exec()
  } catch (err) {
    console.error('ai-draft: stats failed', err)
  }
}

function periods() {
  const now = new Date().toISOString()
  return { day: now.slice(0, 10), month: now.slice(0, 7) }
}

function visitorKey(ip: string | null) {
  const salt = process.env.IP_HASH_SALT
  if (!ip || !isIP(ip) || !salt) return null
  return `ai-draft:visitor:${createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32)}`
}

function isLimit(value: string): value is DraftLimit {
  return ['disabled', 'already-used', 'capacity', 'budget'].includes(value)
}
