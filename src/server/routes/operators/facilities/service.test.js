import { describe, test, expect, vi } from 'vitest'
import { getAssignedFacilities } from './service.js'
import { api } from '#/server/common/helpers/api-client.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn() }
}))

describe('facilities service', () => {
  test("asks the backend for the person's facilities", async () => {
    const assigned = { reportingYear: 2025, facilities: [] }
    api.get.mockResolvedValue(assigned)

    await expect(getAssignedFacilities({ credential: 'abc' })).resolves.toBe(
      assigned
    )
    expect(api.get).toHaveBeenCalledWith('/assigned-facilities', {
      credential: 'abc'
    })
  })
})
