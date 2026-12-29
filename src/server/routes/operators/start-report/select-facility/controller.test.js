import { describe, test, expect, vi } from 'vitest'
import { selectFacilityController } from './controller.js'

describe('select facility controller', () => {
  test('stores the national ID and redirects to start report', () => {
    const set = vi.fn()
    const request = {
      payload: { nationalId: 'MOCK-3' },
      yar: { set }
    }
    const h = {
      redirect: vi.fn(() => ({ code: vi.fn(() => ({ redirected: true })) }))
    }

    selectFacilityController.handler(request, h)

    expect(set).toHaveBeenCalledWith('selectedNationalId', 'MOCK-3')
    expect(set).toHaveBeenCalledWith('facilityReport', null)
    expect(h.redirect).toHaveBeenCalledWith('/operators/start-report')
  })
})
