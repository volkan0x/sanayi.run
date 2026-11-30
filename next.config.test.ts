import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('botid/next/config', () => ({
  withBotId: (config: unknown) => config
}))

describe('Server Action origins', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('allows localhost:3000 only in Codespaces development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('CODESPACES', 'true')
    const { default: config } = await import('./next.config.mjs')
    expect(config.experimental?.serverActions?.allowedOrigins).toEqual([
      'localhost:3000'
    ])
  })

  it.each([
    ['production', 'true'],
    ['development', 'false']
  ])(
    'does not add an exception in %s with CODESPACES=%s',
    async (env, codespaces) => {
      vi.stubEnv('NODE_ENV', env)
      vi.stubEnv('CODESPACES', codespaces)
      const { default: config } = await import('./next.config.mjs')
      expect(config.experimental?.serverActions?.allowedOrigins).toBeUndefined()
    }
  )
})
