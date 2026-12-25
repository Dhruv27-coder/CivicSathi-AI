import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfigError, readConfig } from '../api/_lib/env.ts'
import { CallerKeyUnavailableError, callerKey } from '../api/_lib/http.ts'
import { getAnalyzeDeps, resetRuntime } from '../api/_lib/runtime.ts'

describe('IP_HASH_SALT configuration (B6)', () => {
  it('requires a configured salt in production instead of using a public fallback', () => {
    for (const nodeEnv of ['production', ' Production ']) {
      for (const salt of [undefined, '', '   ']) {
        expect(() => readConfig({ NODE_ENV: nodeEnv, IP_HASH_SALT: salt }), nodeEnv).toThrow(
          ConfigError,
        )
        expect(() => readConfig({ NODE_ENV: nodeEnv, IP_HASH_SALT: salt }), nodeEnv).toThrow(
          /IP_HASH_SALT/,
        )
      }
    }
  })

  it('uses a configured production salt without exposing it in config errors', () => {
    const configured = 'prod-salt-value-that-must-not-leak'
    const config = readConfig({ NODE_ENV: 'production', IP_HASH_SALT: `  ${configured}  ` })
    expect(config.ipSalt).toBe(configured)
    expect(config.nodeEnv).toBe('production')

    let message = ''
    try {
      readConfig({ NODE_ENV: 'production', IP_HASH_SALT: '   ' })
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).toContain('IP_HASH_SALT')
    expect(message).not.toContain(configured)
  })

  it('keeps local development working with a generated per-process salt', () => {
    const first = readConfig({})
    const second = readConfig({ NODE_ENV: 'development' })
    expect(first.ipSalt.length).toBeGreaterThan(0)
    expect(first.ipSalt).toBe(second.ipSalt)
    expect(first.ipSalt).not.toBe('unsalted-dev-only')
  })
})

describe('production runtime configuration failure', () => {
  const previous = { ...process.env }

  beforeEach(() => {
    resetRuntime()
  })

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in previous)) delete process.env[key]
    }
    Object.assign(process.env, previous)
    resetRuntime()
  })

  it('fails closed when the production salt is missing', () => {
    process.env.NODE_ENV = 'production'
    delete process.env.IP_HASH_SALT
    expect(() => getAnalyzeDeps()).toThrow(ConfigError)
    resetRuntime()
  })
})

describe('callerKey', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function requestFrom(ip: string): Request {
    return new Request('http://localhost/api/analyze-issue', {
      headers: { 'x-forwarded-for': ip },
    })
  }

  it('returns stable salted SHA-256 hashes without exposing the raw address or salt', async () => {
    const first = await callerKey(requestFrom('203.0.113.10'), 'secret-salt', {
      nodeEnv: 'production',
    })
    const again = await callerKey(requestFrom('203.0.113.10'), 'secret-salt', {
      nodeEnv: 'development',
    })
    const other = await callerKey(requestFrom('203.0.113.11'), 'secret-salt', {
      nodeEnv: 'production',
    })

    const expected = createHash('sha256')
      .update('secret-salt:203.0.113.10')
      .digest('hex')
      .slice(0, 32)
    expect(first).toBe(expected)
    expect(first).toBe(again)
    expect(first).not.toBe(other)
    expect(first).not.toContain('203.0.113.10')
    expect(first).not.toContain('secret-salt')
  })

  it('fails closed in production when WebCrypto SHA-256 is unavailable', async () => {
    const spy = vi
      .spyOn(globalThis.crypto.subtle, 'digest')
      .mockRejectedValue(new Error('WebCrypto unavailable'))

    for (const nodeEnv of ['production', ' Production ']) {
      await expect(
        callerKey(requestFrom('203.0.113.10'), 'secret-salt', { nodeEnv }),
        nodeEnv,
      ).rejects.toBeInstanceOf(CallerKeyUnavailableError)
    }
    expect(spy).toHaveBeenCalled()

    try {
      await callerKey(requestFrom('203.0.113.10'), 'secret-salt', { nodeEnv: 'production' })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      expect(message).not.toContain('203.0.113.10')
      expect(message).not.toContain('secret-salt')
    }
  })

  it('keeps per-caller buckets distinct in local development when WebCrypto is unavailable', async () => {
    const spy = vi
      .spyOn(globalThis.crypto.subtle, 'digest')
      .mockRejectedValue(new Error('WebCrypto unavailable'))

    const first = await callerKey(requestFrom('203.0.113.10'), 'secret-salt', {
      nodeEnv: 'development',
    })
    const again = await callerKey(requestFrom('203.0.113.10'), 'secret-salt', {
      nodeEnv: 'development',
    })
    const other = await callerKey(requestFrom('203.0.113.11'), 'secret-salt', {
      nodeEnv: 'development',
    })

    expect(spy).toHaveBeenCalled()
    expect(first).not.toBe('fallback')
    expect(first).toBe(again)
    expect(first).not.toBe(other)
    expect(first).not.toContain('203.0.113.10')
    expect(first).not.toContain('secret-salt')
  })
})
