import { describe, test, expect, vi } from 'vitest'
import { getFacilityReport, openFacilityReport } from './service.js'
import { api } from '#/server/common/helpers/api-client.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn(), post: vi.fn() }
}))

const REPORT_ID = '0'.repeat(24)

describe('facility report service', () => {
  test('opens the report with the National ID and the credential', async () => {
    api.post.mockResolvedValue({ reportId: REPORT_ID })

    await expect(
      openFacilityReport({ credential: 'abc', nationalId: 'E1' })
    ).resolves.toEqual({ reportId: REPORT_ID })
    expect(api.post).toHaveBeenCalledWith(
      '/facility-reports',
      { nationalId: 'E1' },
      { credential: 'abc' }
    )
  })

  test('gets the report by its ID with the credential', async () => {
    api.get.mockResolvedValue({ facilityName: 'Site' })

    await expect(
      getFacilityReport({ credential: 'abc', reportId: REPORT_ID })
    ).resolves.toEqual({ facilityName: 'Site' })
    expect(api.get).toHaveBeenCalledWith(`/facility-reports/${REPORT_ID}`, {
      credential: 'abc'
    })
  })
})
