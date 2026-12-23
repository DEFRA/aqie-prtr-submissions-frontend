import { describe, test, expect, vi } from 'vitest'
import { startReportController } from './controller.js'
import { getAssignedFacilities } from '#/server/routes/operators/facilities/service.js'

vi.mock('#/server/routes/operators/facilities/service.js', () => ({
  getAssignedFacilities: vi.fn()
}))

const h = {
  view: vi.fn((template, context) => ({ template, context })),
  redirect: vi.fn((path) => ({ redirectTo: path }))
}

describe('start report controller', () => {
  test('renders the selected facility and actions', async () => {
    getAssignedFacilities.mockResolvedValue({
      reportingYear: 2025,
      facilities: [
        {
          nationalId: 'MOCK-3',
          facilityName: 'Celsa Swansea Scrap Yard'
        }
      ]
    })
    const request = {
      yar: { get: vi.fn(() => 'MOCK-3') },
      app: { language: 'en-GB' }
    }

    const result = await startReportController.handler(request, h)

    expect(result.template).toBe('operators/start-report/index')
    expect(result.context).toMatchObject({
      pageTitle: 'Report industrial emissions',
      facilityName: 'Celsa Swansea Scrap Yard',
      intro:
        'Use this service to report 2025 data for the UK Pollutant Release and Transfer Register (PRTR).',
      notResponsibleHref: '/operators/facilities/not-responsible',
      nationalId: 'MOCK-3'
    })
  })

  test.each([
    ['has no address', undefined, []],
    [
      'has an address',
      {
        streetName: 'Graigola Wharf, King’s Dock',
        cityName: 'Swansea',
        countyName: null,
        postcode: 'SA1 8QT'
      },
      ['Graigola Wharf, King’s Dock', 'Swansea', 'SA1 8QT']
    ]
  ])('when the facility %s', async (_name, address, addressLines) => {
    getAssignedFacilities.mockResolvedValue({
      reportingYear: 2025,
      facilities: [{ nationalId: 'MOCK-3', facilityName: 'Site', address }]
    })
    const request = { yar: { get: vi.fn(() => 'MOCK-3') } }

    const { context } = await startReportController.handler(request, h)

    expect(context.addressLines).toEqual(addressLines)
  })

  test.each([
    ['not-started', 'Start report'],
    ['in-progress', 'Continue report'],
    ['in_progress', 'Continue report']
  ])('when the status is %s the button says %s', async (status, startText) => {
    getAssignedFacilities.mockResolvedValue({
      reportingYear: 2025,
      facilities: [{ nationalId: 'MOCK-3', facilityName: 'Site', status }]
    })
    const request = { yar: { get: vi.fn(() => 'MOCK-3') } }

    const { context } = await startReportController.handler(request, h)

    expect(context.startText).toBe(startText)
  })

  test.each(['in-review', 'in_review', 'submitted', 'zero-return-submitted'])(
    'goes to the submitted page when the status is %s',
    async (status) => {
      getAssignedFacilities.mockResolvedValue({
        reportingYear: 2025,
        facilities: [{ nationalId: 'MOCK-3', facilityName: 'Site', status }]
      })
      const request = { yar: { get: vi.fn(() => 'MOCK-3') } }

      const result = await startReportController.handler(request, h)

      expect(result.redirectTo).toBe('/operators/submitted')
    }
  )

  test('redirects to the facility list when no facility is selected', async () => {
    const request = { yar: { get: vi.fn(() => null) } }

    const result = await startReportController.handler(request, h)

    expect(result.redirectTo).toBe('/operators/select-facility')
  })
})
