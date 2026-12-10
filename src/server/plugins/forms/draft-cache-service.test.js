import { describe, test, expect, vi, beforeEach } from 'vitest'
import { saveDraftPage } from './draft-service.js'
import { DraftCacheService, toAnswers } from './draft-cache-service.js'

vi.mock('./draft-service.js', () => ({ saveDraftPage: vi.fn() }))

const STORED = {
  $$__referenceNumber: 'ref',
  __stateNotYetValidated: {},
  KvHONC: 'Methane',
  WReiuv: 5
}

function makeService() {
  const server = {
    cache: () => ({
      set: vi.fn(),
      get: vi.fn().mockResolvedValue(STORED)
    }),
    logger: {}
  }
  return new DraftCacheService({ server, cacheName: 'session' })
}

function makeRequest(overrides = {}) {
  return {
    method: 'post',
    path: '/operators/facility-report/pollutant-release/air/amount',
    params: { slug: 'air', path: 'amount' },
    yar: { id: 'session-1', get: vi.fn(() => ({ nationalId: 'E119_160' })) },
    ...overrides
  }
}

describe('toAnswers', () => {
  test("keeps the question answers and drops the engine's own keys", () => {
    expect(toAnswers(STORED)).toEqual({ KvHONC: 'Methane', WReiuv: 5 })
  })
})

describe('DraftCacheService.setState', () => {
  beforeEach(() => {
    saveDraftPage.mockResolvedValue({})
  })

  test('saves the answers so far to the backend when a page is posted', async () => {
    await makeService().setState(makeRequest(), STORED)

    expect(saveDraftPage).toHaveBeenCalledWith({
      nationalId: 'E119_160',
      journey: 'pollutant-release',
      form: 'air',
      page: 'amount',
      answers: { KvHONC: 'Methane', WReiuv: 5 }
    })
  })

  test.each([
    ['the request is not a POST', { method: 'get' }],
    ['no facility is selected', { yar: { id: 's', get: () => undefined } }],
    ['the URL is not in a journey', { path: '/operators/other/air/amount' }],
    ['there is no page', { params: { slug: 'air' } }]
  ])('does not save when %s', async (_name, overrides) => {
    await makeService().setState(makeRequest(overrides), STORED)

    expect(saveDraftPage).not.toHaveBeenCalled()
  })

  test('passes on a failed save', async () => {
    saveDraftPage.mockRejectedValue(new Error('backend down'))

    await expect(makeService().setState(makeRequest(), STORED)).rejects.toThrow(
      'backend down'
    )
  })
})
