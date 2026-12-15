import { describe, test, expect, vi } from 'vitest'
import { config } from '#/config/config.js'
import { api } from '#/server/common/helpers/api-client.js'
import { saveEntry, toAnswers } from './entry-service.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { post: vi.fn() }
}))

describe('toAnswers', () => {
  test("keeps the answers to the form's questions and drops the engine's own state", () => {
    expect(
      toAnswers({
        pollutant: 'Methane',
        totalAmount: 5,
        $$__referenceNumber: 'ref',
        __stateNotYetValidated: {}
      })
    ).toEqual({ pollutant: 'Methane', totalAmount: 5 })
  })
})

describe('saveEntry', () => {
  test("posts the form and answers to the report's entries with the credential", async () => {
    config.set('accessStub.credential', 'stub-several-facilities')
    api.post.mockResolvedValue({ entryId: 'e1' })

    await expect(
      saveEntry({
        reportId: 'r 1',
        journey: 'pollutant-release',
        form: 'air',
        answers: { totalAmount: 5 }
      })
    ).resolves.toEqual({ entryId: 'e1' })

    expect(api.post).toHaveBeenCalledWith(
      '/facility-reports/r%201/entries/pollutant-release',
      { form: 'air', answers: { totalAmount: 5 } },
      { credential: 'stub-several-facilities' }
    )
    config.set('accessStub.credential', '')
  })
})
