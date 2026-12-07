import { describe, beforeAll, afterAll, test, expect } from 'vitest'
import { createServer } from '#/server/server.js'

describe('Operator data collection module', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('GET /operators redirects to the landing page', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/operators'
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('/operators/select-facility')
  })
})
