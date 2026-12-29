import { describe, test, expect, vi, beforeEach } from 'vitest'
import { facilityReportController } from './controller.js'
import { getFacilityReport } from './service.js'
import {
  FACILITIES_PATH,
  REPORT_PATH
} from '#/server/common/constants/operator-paths.js'
import {
  REPORT,
  REPORT_ID,
  chosenRequest,
  h,
  testNeedsChosenReport
} from './controller-test-helpers.js'

vi.mock('./service.js', () => ({ getFacilityReport: vi.fn() }))

describe('the report page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getFacilityReport.mockResolvedValue(REPORT)
  })

  test('shows the report from the backend', async () => {
    const request = chosenRequest()
    const { template, context } = await facilityReportController.handler(
      request,
      h
    )

    expect(getFacilityReport).toHaveBeenCalledWith({
      credential: null,
      reportId: REPORT_ID
    })
    expect(template).toBe('operators/facility-report/index')
    expect(request.yar.set).toHaveBeenCalledWith(
      'selectedFacilityName',
      'Celsa Swansea'
    )
    expect(context).toMatchObject({
      pageTitle: 'Celsa Swansea report for 2025',
      backLink: { href: FACILITIES_PATH },
      submitHref: `${REPORT_PATH}/submit`
    })
    expect(context.sections.map((section) => section.title)).toEqual([
      'Pollutant releases',
      'Pollutant transfers to wastewater',
      'Waste transfers'
    ])
  })

  test('keeps a $ in the facility name as it is', async () => {
    getFacilityReport.mockResolvedValue({
      ...REPORT,
      facilityName: "Plant $' Works"
    })

    const { context } = await facilityReportController.handler(
      chosenRequest(),
      h
    )

    expect(context.pageTitle).toBe("Plant $' Works report for 2025")
  })

  test('uses the Welsh text when the request language is cy', async () => {
    const { context } = await facilityReportController.handler(
      chosenRequest({ app: { language: 'cy' } }),
      h
    )

    expect(context.pageTitle).toBe('Celsa Swansea report for 2025 --CY')
  })

  testNeedsChosenReport(facilityReportController, getFacilityReport)
})
