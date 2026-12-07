import { describe, test, expect, vi } from 'vitest'
import { config } from '#/config/config.js'
import { api } from '#/server/common/helpers/api-client.js'
import { saveDraftPage } from './draft-service.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { put: vi.fn() }
}))

describe('saveDraftPage', () => {
  test("puts the page and answers to the facility's draft with the credential", async () => {
    config.set('accessStub.credential', 'stub-several-facilities')
    api.put.mockResolvedValue({ reportId: 'r1' })

    await expect(
      saveDraftPage({
        nationalId: 'E119 160',
        journey: 'pollutant-release',
        form: 'air',
        page: 'amount',
        answers: { WReiuv: 5 }
      })
    ).resolves.toEqual({ reportId: 'r1' })

    expect(api.put).toHaveBeenCalledWith(
      '/draft-facility-reports/E119%20160/pollutant-release/air',
      { page: 'amount', answers: { WReiuv: 5 } },
      { credential: 'stub-several-facilities' }
    )
    config.set('accessStub.credential', '')
  })
})
