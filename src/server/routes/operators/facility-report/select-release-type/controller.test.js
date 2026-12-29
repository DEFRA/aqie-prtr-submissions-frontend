import { describe, test, expect, vi, beforeEach } from 'vitest'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import {
  selectReleaseTypeController,
  submitReleaseTypeController
} from './controller.js'
import { getFacilityReport } from '../service.js'
import { REPORT_PATH } from '#/server/common/constants/operator-paths.js'
import {
  REPORT,
  chosenRequest,
  h,
  testNeedsChosenReport
} from '../controller-test-helpers.js'

vi.mock('../service.js', () => ({ getFacilityReport: vi.fn() }))

const SELECT_TYPE_VIEW = 'operators/facility-report/select-release-type/index'
const clearState = vi.fn()

// A POST from someone who has chosen a facility, with the forms engine's cache.
const postRequest = (payload, options = {}) => ({
  ...chosenRequest({ payload, ...options }),
  server: {
    plugins: { 'forms-engine-plugin': { cacheService: { clearState } } }
  }
})

describe('choosing the type of release', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getFacilityReport.mockResolvedValue(REPORT)
  })

  describe('the page', () => {
    test('offers air, water and land and names the facility', async () => {
      const { template, context } = await selectReleaseTypeController.handler(
        chosenRequest(),
        h
      )

      expect(template).toBe(SELECT_TYPE_VIEW)
      expect(context).toMatchObject({
        pageTitle: 'What type of release was it?',
        facilityName: 'Celsa Swansea',
        backLink: { href: REPORT_PATH },
        cancelHref: REPORT_PATH
      })
      expect(context.errorMessage).toBeUndefined()
      expect(context.items).toEqual([
        { value: 'air', text: 'Release to air' },
        { value: 'water', text: 'Release to water' },
        { value: 'land', text: 'Release to land' }
      ])
    })

    test('uses the Welsh text when the request language is cy', async () => {
      const { context } = await selectReleaseTypeController.handler(
        chosenRequest({ app: { language: 'cy' } }),
        h
      )

      expect(context.pageTitle).toBe('What type of release was it? --CY')
    })

    testNeedsChosenReport(selectReleaseTypeController, getFacilityReport)
  })

  describe('the chosen type', () => {
    const viewWithCode = vi.fn((template, context) => ({
      template,
      context,
      code: (statusCode) => ({ template, context, statusCode })
    }))

    test.each(['air', 'water', 'land'])(
      'goes to the %s form, after clearing answers left from before',
      async (releaseType) => {
        const request = postRequest({ releaseType })

        const result = await submitReleaseTypeController.handler(request, h)

        expect(result.redirectedTo).toBe(
          `${REPORT_PATH}/pollutant-release/${releaseType}`
        )
        expect(clearState).toHaveBeenCalledTimes(3)
        for (const slug of ['air', 'water', 'land']) {
          expect(clearState).toHaveBeenCalledWith({
            yar: request.yar,
            params: { slug }
          })
        }
      }
    )

    test.each([
      ['nothing is chosen', undefined],
      ['an unknown type is sent', { releaseType: 'sea' }]
    ])('shows an error and clears nothing when %s', async (_name, payload) => {
      const result = await submitReleaseTypeController.handler(
        postRequest(payload),
        { view: viewWithCode, redirect: h.redirect }
      )

      expect(result.statusCode).toBe(statusCodes.badRequest)
      expect(result.template).toBe(SELECT_TYPE_VIEW)
      expect(result.context.errorMessage).toBe('Select the type of release')
      expect(clearState).not.toHaveBeenCalled()
    })

    testNeedsChosenReport(submitReleaseTypeController, getFacilityReport)
  })
})
