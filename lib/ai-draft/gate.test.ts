import { beforeEach, describe, expect, it, vi } from 'vitest'

const redis = vi.hoisted(() => ({
  eval: vi.fn<(script: string, keys: string[], args: string[]) => Promise<string>>(),
}))
vi.mock('@upstash/redis', () => ({ Redis: { fromEnv: () => redis } }))

import {
  DAILY_GLOBAL_LIMIT,
  DAILY_VISITOR_LIMIT,
  ENABLED_KEY,
  MONTHLY_BUDGET_CENTS,
  admit,
  release,
} from './gate'

beforeEach(() => {
  redis.eval.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('IP_HASH_SALT', 'salt')
})

describe('admission gate', () => {
  it('admits when the script says ok, keyed by a salted hash and never the raw address', async () => {
    redis.eval.mockResolvedValue('ok')
    expect(await admit('203.0.113.7', 1)).toMatchObject({
      visitor: expect.stringMatching(/^ai-draft:visitor:/),
      ticket: expect.stringMatching(/:ticket:/),
    })
    const [script, keys, args] = redis.eval.mock.calls[0]
    expect(script).toContain('INCR')
    expect(keys[0]).toBe(ENABLED_KEY)
    expect(keys[1]).toMatch(/^ai-draft:visitor:[0-9a-f]{32}$/)
    expect(keys.join()).not.toContain('203.0.113.7')
    expect(args.slice(0, 3)).toEqual([
      String(DAILY_GLOBAL_LIMIT),
      '1',
      String(MONTHLY_BUDGET_CENTS),
    ])
    expect(args[6]).toBe(String(DAILY_VISITOR_LIMIT))
  })

  it('checks every limit before it writes anything', async () => {
    redis.eval.mockResolvedValue('ok')
    await admit('203.0.113.7', 1)
    const script: string = redis.eval.mock.calls[0][0]
    const lastCheck = script.lastIndexOf("return 'budget'")
    const firstWrite = script.indexOf("redis.call('INCR'")
    expect(lastCheck).toBeGreaterThan(0)
    expect(firstWrite).toBeGreaterThan(lastCheck)
  })

  it.each(['disabled', 'already-used', 'capacity', 'budget'])('passes on %s', async reason => {
    redis.eval.mockResolvedValue(reason)
    expect(await admit('203.0.113.7', 1)).toBe(reason)
  })

  it.each([
    ['no address', null],
    ['a malformed address', 'not-an-ip'],
  ])('fails closed with %s, without asking Redis', async (_, ip) => {
    expect(await admit(ip, 1)).toBe('disabled')
    expect(redis.eval).not.toHaveBeenCalled()
  })

  it('fails closed without a salt', async () => {
    vi.stubEnv('IP_HASH_SALT', '')
    expect(await admit('203.0.113.7', 1)).toBe('disabled')
    expect(redis.eval).not.toHaveBeenCalled()
  })

  it('fails closed when Redis is unreachable or answers something unknown', async () => {
    redis.eval.mockRejectedValueOnce(new Error('down'))
    expect(await admit('203.0.113.7', 1)).toBe('disabled')
    redis.eval.mockResolvedValueOnce('surprise')
    expect(await admit('203.0.113.7', 1)).toBe('disabled')
  })

  it('releases only the ticket from that admission, once and within its window', async () => {
    redis.eval.mockResolvedValue('ok')
    const admission = await admit('203.0.113.7', 1)
    if (typeof admission === 'string') throw new Error('Expected admission')
    const next = await admit('203.0.113.7', 1)
    if (typeof next === 'string') throw new Error('Expected admission')
    expect(next.ticket).not.toBe(admission.ticket)
    await release(admission)
    const [script, keys] = redis.eval.mock.calls[2]
    expect(script).toContain("if redis.call('DEL', KEYS[2]) == 0 then return 0 end")
    expect(script.indexOf("redis.call('DEL', KEYS[2])")).toBeLessThan(
      script.indexOf("redis.call('DECR'"),
    )
    expect(keys).toEqual([admission.visitor, admission.ticket])
    const [admitScript, admitKeys] = redis.eval.mock.calls[0]
    expect(admitKeys[4]).toBe(admission.ticket)
    expect(admitScript).toContain("redis.call('PTTL', KEYS[2])")
    expect(admitScript).toContain("redis.call('SET', KEYS[5], '1', 'PX', ttl)")
  })
})
