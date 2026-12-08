import { vi } from 'vitest'

const overrides = { isProduction: false, isTest: false }
vi.mock(import('#/config/config.js'), async (importOriginal) => {
  const { config } = await importOriginal()
  return {
    config: { get: (k) => (k in overrides ? overrides[k] : config.get(k)) }
  }
})
vi.mock('vite', () => ({
  createServer: vi.fn(async () => ({ middlewares: 'vite-middleware' }))
}))
vi.mock('@defra/hapi-connect', () => ({ default: { name: 'hapi-connect' } }))

// Importing router.js loads every route, which is slow when the whole suite runs at once
const IMPORT_TIMEOUT_MS = 30000

describe('router', () => {
  test(
    'mounts the Vite middleware outside production and test',
    async () => {
      const hapiConnect = (await import('@defra/hapi-connect')).default
      const { router } = await import('./router.js')
      const server = { register: vi.fn() }

      await router.plugin.register(server)

      expect(server.register).toHaveBeenCalledWith({
        plugin: hapiConnect,
        options: { path: '/public', middleware: ['vite-middleware'] }
      })
    },
    IMPORT_TIMEOUT_MS
  )
})
