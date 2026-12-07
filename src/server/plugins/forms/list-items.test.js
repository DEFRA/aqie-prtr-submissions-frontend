import { describe, test, expect, vi, afterEach } from 'vitest'
import { config } from '#/config/config.js'
import { api } from '#/server/common/helpers/api-client.js'
import { pollutants } from '#/server/mocks/pollutants.js'
import { getListItems } from './list-items.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn() }
}))

describe('getListItems', () => {
  afterEach(() => {
    config.set('backendApi.mockEnabled', true)
  })

  test('returns the dummy items while mocking is on', async () => {
    config.set('backendApi.mockEnabled', true)

    await expect(getListItems('/pollutants')).resolves.toBe(pollutants.items)
    expect(api.get).not.toHaveBeenCalled()
  })

  test('ignores the query when finding the dummy items', async () => {
    await expect(getListItems('/pollutants?releaseType=air')).resolves.toBe(
      pollutants.items
    )
  })

  test('asks the backend when mocking is off', async () => {
    config.set('backendApi.mockEnabled', false)
    api.get.mockResolvedValue({ items: [{ id: 'a', text: 'A', value: 'A' }] })

    await expect(getListItems('/pollutants?releaseType=air')).resolves.toEqual([
      { id: 'a', text: 'A', value: 'A' }
    ])
    expect(api.get).toHaveBeenCalledWith('/pollutants?releaseType=air')
  })
})
