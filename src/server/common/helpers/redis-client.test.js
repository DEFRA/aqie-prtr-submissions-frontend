import { vi } from 'vitest'

import { Cluster, Redis } from 'ioredis'

import { config } from '#/config/config.js'
import { buildRedisClient } from './redis-client.js'

vi.mock('ioredis', () => ({
  ...vi.importActual('ioredis'),
  Cluster: vi.fn(function () {
    return { on: vi.fn() }
  }),
  Redis: vi.fn(function () {
    return { on: vi.fn() }
  })
}))

const mockLogger = { info: vi.fn(), error: vi.fn() }
vi.mock('./logging/logger.js', () => ({ createLogger: () => mockLogger }))

describe('#buildRedisClient', () => {
  describe('When Redis Single InstanceCache is requested', () => {
    beforeEach(() => {
      buildRedisClient(config.get('redis'))
    })

    test('Should instantiate a single Redis client', () => {
      expect(Redis).toHaveBeenCalledWith({
        db: 0,
        enableReadyCheck: false,
        host: '127.0.0.1',
        keyPrefix: 'aqie-prtr-submissions-frontend:',
        port: 6379
      })
    })
  })

  describe('When a Redis Cluster is requested', () => {
    beforeEach(() => {
      buildRedisClient({
        ...config.get('redis'),
        useSingleInstanceCache: false,
        useTLS: true,
        username: 'user',
        password: 'pass'
      })
    })

    test('Should instantiate a Redis Cluster client', () => {
      expect(Cluster).toHaveBeenCalledWith(
        [{ host: '127.0.0.1', port: 6379 }],
        {
          dnsLookup: expect.any(Function),
          keyPrefix: 'aqie-prtr-submissions-frontend:',
          redisOptions: {
            db: 0,
            enableReadyCheck: false,
            password: 'pass',
            tls: {},
            username: 'user'
          },
          slotsRefreshTimeout: 10000
        }
      )
    })

    test('logs connect and error events', () => {
      const client = buildRedisClient(config.get('redis'))
      const handler = (evt) => client.on.mock.calls.find(([e]) => e === evt)[1]

      handler('connect')()
      handler('error')(new Error('boom'))

      expect(mockLogger.info).toHaveBeenCalledWith('Connected to Redis server')
      expect(mockLogger.error).toHaveBeenCalledWith(
        'Redis connection error Error: boom'
      )
    })

    test('cluster dnsLookup returns the address unchanged', () => {
      buildRedisClient({
        ...config.get('redis'),
        useSingleInstanceCache: false
      })
      const { dnsLookup } = Cluster.mock.calls.at(-1)[1]
      const callback = vi.fn()

      dnsLookup('10.0.0.1', callback)

      expect(callback).toHaveBeenCalledWith(null, '10.0.0.1')
    })
  })
})
