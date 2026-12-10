import { describe, test, expect, vi, beforeEach } from 'vitest'
import {
  cannotSubmitController,
  facilityReportController,
  openFacilityReportController,
  submitReportController
} from './controller.js'
import { getFacilityReport, openFacilityReport } from './service.js'

vi.mock('./service.js', () => ({
  getFacilityReport: vi.fn(),
  openFacilityReport: vi.fn()
}))

const LIST_PATH = '/operators/select-facility'
const REPORT_PATH = '/operators/facility-report'
const REPORT_ID = '0'.repeat(24)
const REPORT = {
  reportingYear: 2025,
  facilityName: 'Celsa Swansea',
  isEditable: true,
  pollutantReleases: [],
  pollutantTransfers: [],
  wasteTransfers: []
}

const h = {
  view: vi.fn((template, context) => ({ template, context })),
  redirect: vi.fn((location) => ({
    redirectedTo: location,
    code: (statusCode) => ({ redirectedTo: location, statusCode })
  }))
}

function makeRequest({ session, payload, app } = {}) {
  return {
    payload,
    app,
    yar: { get: vi.fn(() => session), set: vi.fn() }
  }
}

// A request from someone who has chosen a facility on the list.
const chosenRequest = (options = {}) =>
  makeRequest({ session: { reportId: REPORT_ID }, ...options })

describe('facility report controller', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getFacilityReport.mockResolvedValue(REPORT)
  })

  test('choosing a facility opens its report and keeps its IDs in the session', async () => {
    openFacilityReport.mockResolvedValue({ reportId: REPORT_ID })
    const request = makeRequest({ payload: { nationalId: 'E1' } })

    const result = await openFacilityReportController.handler(request, h)

    expect(openFacilityReport).toHaveBeenCalledWith({
      credential: null,
      nationalId: 'E1'
    })
    expect(request.yar.set).toHaveBeenCalledWith('facilityReport', {
      reportId: REPORT_ID,
      nationalId: 'E1'
    })
    expect(result).toEqual({ redirectedTo: REPORT_PATH, statusCode: 303 })
  })

  describe('the report page', () => {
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
        backLink: { href: LIST_PATH },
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
  })

  describe('Submit', () => {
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
  })

  test('the cannot submit page names the facility', async () => {
    const { template, context } = await cannotSubmitController.handler(
      chosenRequest(),
      h
    )

    expect(template).toBe('operators/facility-report/cannot-submit')
    expect(context).toMatchObject({
      pageTitle: 'You cannot submit this report yet',
      facilityName: 'Celsa Swansea',
      returnHref: REPORT_PATH
    })
  })

  describe.each([
    ['the report page', facilityReportController],
    ['Submit', submitReportController],
    ['the cannot submit page', cannotSubmitController]
  ])('%s', (_name, controller) => {
    test('goes back to the list when no facility has been chosen', async () => {
      const result = await controller.handler(makeRequest(), h)

      expect(getFacilityReport).not.toHaveBeenCalled()
      expect(result.redirectedTo).toBe(LIST_PATH)
    })

    test('goes back to the list when the report has been submitted', async () => {
      getFacilityReport.mockResolvedValue({ ...REPORT, isEditable: false })

      const result = await controller.handler(chosenRequest(), h)

      expect(result.redirectedTo).toBe(LIST_PATH)
    })
  })
})
