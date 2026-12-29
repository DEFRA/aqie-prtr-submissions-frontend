import { describe, test, expect, vi, beforeEach } from 'vitest'
import { cannotSubmitController } from './controller.js'
import { getFacilityReport } from '../service.js'
import { REPORT_PATH } from '#/server/common/constants/operator-paths.js'
import {
  REPORT,
  chosenRequest,
  h,
  testNeedsChosenReport
} from '../controller-test-helpers.js'

vi.mock('../service.js', () => ({ getFacilityReport: vi.fn() }))

describe('the cannot submit page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getFacilityReport.mockResolvedValue(REPORT)
  })

  test('names the facility', async () => {
    const { template, context } = await cannotSubmitController.handler(
      chosenRequest(),
      h
    )

    expect(template).toBe('operators/facility-report/cannot-submit/index')
    expect(context).toMatchObject({
      pageTitle: 'You cannot submit this report yet',
      facilityName: 'Celsa Swansea',
      returnHref: REPORT_PATH
    })
  })

  testNeedsChosenReport(cannotSubmitController, getFacilityReport)
})
