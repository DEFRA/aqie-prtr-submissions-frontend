import { describe, test, expect, vi } from 'vitest'
import { openFacilityReportController } from './controller.js'
import { openFacilityReport } from '../service.js'
import { REPORT_PATH } from '#/server/common/constants/operator-paths.js'
import { REPORT_ID, h, makeRequest } from '../controller-test-helpers.js'

vi.mock('../service.js', () => ({ openFacilityReport: vi.fn() }))

describe('opening a facility report', () => {
  test('opens the chosen facility and keeps the report ID in the session', async () => {
    openFacilityReport.mockResolvedValue({ reportId: REPORT_ID })
    const request = makeRequest({ payload: { nationalId: 'E1' } })

    const result = await openFacilityReportController.handler(request, h)

    expect(openFacilityReport).toHaveBeenCalledWith({
      credential: null,
      nationalId: 'E1'
    })
    expect(request.yar.set).toHaveBeenCalledWith('facilityReport', {
      reportId: REPORT_ID
    })
    expect(result).toEqual({ redirectedTo: REPORT_PATH, statusCode: 303 })
  })
})
