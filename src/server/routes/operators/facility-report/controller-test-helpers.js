import { expect, test, vi } from 'vitest'

export const LIST_PATH = '/operators/select-facility'
export const START_PATH = '/operators/start-report'
export const REPORT_PATH = '/operators/facility-report'
export const REPORT_ID = '0'.repeat(24)
export const REPORT = {
  reportingYear: 2025,
  facilityName: 'Celsa Swansea',
  isEditable: true,
  pollutantReleases: [],
  pollutantTransfers: [],
  wasteTransfers: []
}

export const h = {
  view: vi.fn((template, context) => ({ template, context })),
  redirect: vi.fn((location) => ({
    redirectedTo: location,
    code: (statusCode) => ({ redirectedTo: location, statusCode })
  }))
}

export function makeRequest({ session, payload, app } = {}) {
  return {
    payload,
    app,
    yar: { get: vi.fn(() => session), set: vi.fn() }
  }
}

// A request from someone who has chosen a facility on the list.
export const chosenRequest = (options = {}) =>
  makeRequest({ session: { reportId: REPORT_ID }, ...options })

// The tests every page that needs a chosen, editable report shares.
export function testNeedsChosenReport(controller, getFacilityReport) {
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
}
