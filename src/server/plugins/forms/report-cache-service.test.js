import { describe, test, expect, vi } from 'vitest'
import { ReportCacheService } from './report-cache-service.js'

const service = new ReportCacheService({
  server: { cache: vi.fn(), logger: {} },
  cacheName: 'session'
})

const requestFor = (session) => ({
  yar: { id: 'sess', get: vi.fn((key) => session[key]) },
  params: { state: 'summary', slug: 'air' }
})

describe('ReportCacheService', () => {
  test('keeps the answers of different reports apart in one session', () => {
    const first = service.Key(
      requestFor({ facilityReport: { reportId: 'r1' } })
    )
    const second = service.Key(
      requestFor({ facilityReport: { reportId: 'r2' } })
    )

    expect(first.id).toBe('sess:summary:air::r1')
    expect(second.id).toBe('sess:summary:air::r2')
  })

  test('keeps the confirmation identifier in the key', () => {
    const key = service.Key(
      requestFor({ facilityReport: { reportId: 'r1' } }),
      ':confirmation'
    )

    expect(key.id).toBe('sess:summary:air::confirmation:r1')
  })

  test('ends the key with nothing when no report has been chosen', () => {
    expect(service.Key(requestFor({})).id).toBe('sess:summary:air::')
  })
})
