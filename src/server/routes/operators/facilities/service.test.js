import { describe, test, expect, vi } from 'vitest'
import { getFacilities, getFacility } from './service.js'
import { api } from '#/server/common/helpers/api-client.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn() }
}))

describe('facilities service', () => {
  test('fetches facilities through the api client', async () => {
    const facilities = [{ id: '1', name: 'Site', status: 'not-started' }]
    api.get.mockResolvedValue(facilities)

    await expect(getFacilities()).resolves.toBe(facilities)
    expect(api.get).toHaveBeenCalledWith('/facilities')
  })

  test('finds a single facility by id', async () => {
    const facilities = [
      { id: 'a', name: 'A', status: 'not-started' },
      { id: 'b', name: 'B', status: 'not-started' }
    ]
    api.get.mockResolvedValue(facilities)

    await expect(getFacility('b')).resolves.toBe(facilities[1])
    await expect(getFacility('missing')).resolves.toBeUndefined()
  })
})
