import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { config } from '#/config/config.js'
import { facilitiesController } from './controller.js'
import { getAssignedFacilities } from './service.js'

vi.mock('./service.js', () => ({ getAssignedFacilities: vi.fn() }))

const h = { view: vi.fn((template, context) => ({ template, context })) }

const facility = (facilityName, status) => ({
  reportId: null,
  nationalId: 'E1',
  facilityName,
  status
})

const renderWith = async (facilities, request = {}) => {
  getAssignedFacilities.mockResolvedValue({ reportingYear: 2025, facilities })
  return facilitiesController.handler(request, h)
}

describe('facilities controller', () => {
  beforeEach(() => {
    h.view.mockClear()
    getAssignedFacilities.mockReset()
  })

  afterEach(() => {
    config.set('accessStub.credential', '')
  })

  test('renders the facilities view with translated page text', async () => {
    const { template, context } = await renderWith([])

    expect(template).toBe('operators/facilities/index')
    expect(context).toMatchObject({
      pageTitle: 'Facilities you are responsible for',
      listCorrectHeading: 'Is this list correct?',
      missingFacilityLink: 'Tell us about a missing facility',
      facilityYouAreNoteResponsible:
        'Tell us about a facility you are not responsible for',
      facilities: []
    })
  })

  test('falls back to English when the request has no language', async () => {
    const { context } = await renderWith([], {})

    expect(context.pageTitle).toBe('Facilities you are responsible for')
  })

  test('uses the Welsh text when the request language is cy', async () => {
    const { context } = await renderWith([], { app: { language: 'cy' } })

    expect(context.pageTitle).toBe('Facilities you are responsible for --CY')
  })

  test('sends the test credential to the backend', async () => {
    config.set('accessStub.credential', 'stub-several-facilities')

    await renderWith([])

    expect(getAssignedFacilities).toHaveBeenCalledWith({
      credential: 'stub-several-facilities'
    })
  })

  test('sends no credential when none is set', async () => {
    await renderWith([])

    expect(getAssignedFacilities).toHaveBeenCalledWith({ credential: null })
  })

  test.each([
    ['in-progress', 'Report in progress', true],
    ['submitted', 'Report submitted', false],
    ['not-started', 'Not started', true]
  ])(
    'gives status %s the text %s and can open %s',
    async (status, statusText, canOpen) => {
      const { context } = await renderWith([facility('Site', status)])

      expect(context.facilities[0]).toEqual({
        nationalId: 'E1',
        facilityName: 'Site',
        status,
        statusText,
        canOpen
      })
    }
  )

  test.each(['approved', 'rejected', 'published', 'something-new'])(
    'shows no text and cannot open the status %s',
    async (status) => {
      const { context } = await renderWith([facility('Site', status)])

      expect(context.facilities[0]).toMatchObject({
        status: null,
        statusText: '',
        canOpen: false
      })
    }
  )

  test('propagates errors from the service', async () => {
    getAssignedFacilities.mockRejectedValue(new Error('backend down'))

    await expect(facilitiesController.handler({}, h)).rejects.toThrow(
      'backend down'
    )
  })
})
