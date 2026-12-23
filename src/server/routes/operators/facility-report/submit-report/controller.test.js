import { describe, test, expect, vi, beforeEach } from 'vitest'
import { submitReportController } from './controller.js'
import { getFacilityReport } from '../service.js'
import { REPORT_PATH } from '#/server/common/constants/operator-paths.js'
import {
  REPORT,
  chosenRequest,
  h,
  testNeedsChosenReport
} from '../controller-test-helpers.js'

vi.mock('../service.js', () => ({ getFacilityReport: vi.fn() }))

describe('Submit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getFacilityReport.mockResolvedValue(REPORT)
  })

  test('goes to the cannot submit page when the report is empty', async () => {
    const result = await submitReportController.handler(chosenRequest(), h)

    expect(result).toEqual({
      redirectedTo: `${REPORT_PATH}/cannot-submit`,
      statusCode: 303
    })
  })

  test.each(['pollutantReleases', 'pollutantTransfers', 'wasteTransfers'])(
    'goes back to the report when %s has an item',
    async (key) => {
      getFacilityReport.mockResolvedValue({ ...REPORT, [key]: [{}] })

      const result = await submitReportController.handler(chosenRequest(), h)

      expect(result).toEqual({ redirectedTo: REPORT_PATH, statusCode: 303 })
    }
  )

  testNeedsChosenReport(submitReportController, getFacilityReport)
})
