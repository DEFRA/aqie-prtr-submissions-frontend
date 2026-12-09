import { describe, test, expect, vi, beforeEach } from 'vitest'
import { facilityReportController } from './controller.js'
import { getFacility } from '../facilities/service.js'

vi.mock('../facilities/service.js', () => ({ getFacility: vi.fn() }))

const h = {
  view: vi.fn((template, context) => ({ template, context })),
  redirect: vi.fn((location) => ({ redirectedTo: location }))
}

const swansea = { id: 'f-006', name: 'Celsa Swansea' }

function makeRequest({ query = {}, selected, app } = {}) {
  return {
    query,
    app,
    yar: { get: vi.fn(() => selected), set: vi.fn() }
  }
}

describe('facility report controller', () => {
  beforeEach(() => {
    getFacility.mockReset()
    h.view.mockClear()
    h.redirect.mockClear()
  })

  test('stores the facility in the session and redirects to the clean URL', async () => {
    getFacility.mockResolvedValue(swansea)
    const request = makeRequest({ query: { facilityId: 'f-006' } })

    const result = await facilityReportController.handler(request, h)

    expect(getFacility).toHaveBeenCalledWith('f-006')
    expect(request.yar.set).toHaveBeenCalledWith('selectedFacilityId', 'f-006')
    expect(request.yar.set).toHaveBeenCalledWith(
      'selectedFacilityName',
      'Celsa Swansea'
    )
    expect(result).toEqual({ redirectedTo: '/operators/facility-report' })
  })

  test('responds with not found when the requested facility does not exist', async () => {
    getFacility.mockResolvedValue(undefined)
    const request = makeRequest({ query: { facilityId: 'unknown' } })

    await expect(
      facilityReportController.handler(request, h)
    ).rejects.toMatchObject({ isBoom: true, output: { statusCode: 404 } })
    expect(request.yar.set).not.toHaveBeenCalled()
  })

  test('renders the report page for the facility held in the session', async () => {
    getFacility.mockResolvedValue(swansea)

    const { template, context } = await facilityReportController.handler(
      makeRequest({ selected: 'f-006' }),
      h
    )

    expect(getFacility).toHaveBeenCalledWith('f-006')
    expect(template).toBe('operators/facility-report/index')
    expect(context).toMatchObject({
      pageTitle: 'Celsa Swansea report for 2026',
      backLink: { href: '/operators/select-facility' },
      noDataSummary: 'No data to report',
      submitText: 'Submit',
      saveAndReturnText: 'Save and come back later'
    })
    expect(context.sections.map((section) => section.title)).toEqual([
      'Pollutant releases',
      'Pollutant transfers to wastewater',
      'Waste transfers'
    ])
    expect(context.sections[0]).toMatchObject({
      emptyText: 'You have not added any pollutant releases.',
      addText: 'Add'
    })
  })

  test('uses the Welsh text when the request language is cy', async () => {
    getFacility.mockResolvedValue(swansea)

    const { context } = await facilityReportController.handler(
      makeRequest({ selected: 'f-006', app: { language: 'cy' } }),
      h
    )

    expect(context.pageTitle).toBe('Celsa Swansea report for 2026 --CY')
  })

  test('redirects to the facilities list when no facility is in the session', async () => {
    const result = await facilityReportController.handler(makeRequest(), h)

    expect(getFacility).not.toHaveBeenCalled()
    expect(result).toEqual({ redirectedTo: '/operators/select-facility' })
  })

  test('redirects to the facilities list when the stored facility no longer exists', async () => {
    getFacility.mockResolvedValue(undefined)

    const result = await facilityReportController.handler(
      makeRequest({ selected: 'gone' }),
      h
    )

    expect(result).toEqual({ redirectedTo: '/operators/select-facility' })
  })
})
