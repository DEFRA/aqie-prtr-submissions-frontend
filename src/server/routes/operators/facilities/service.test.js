import { describe, test, expect, vi } from 'vitest'
import { getAssignedFacilities, getFacility } from './service.js'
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

  test('finds a single facility by id', async () => {
    const facilities = [
      { nationalId: 'a', facilityName: 'A', status: 'not-started' },
      { nationalId: 'b', facilityName: 'B', status: 'not-started' }
    ]
    api.get.mockResolvedValue({ reportingYear: 2025, facilities })

    await expect(getFacility('b')).resolves.toEqual({ id: 'b', name: 'B' })
    await expect(getFacility('missing')).resolves.toBeUndefined()
  })
})
