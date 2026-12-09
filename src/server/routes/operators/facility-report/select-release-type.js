import { statusCodes } from '#/server/common/constants/status-codes.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import {
  findJourney,
  journeyPath,
  REPORT_PATH
} from '#/server/plugins/forms/journeys.js'
import { getFacility } from '../facilities/service.js'
import { SESSION_KEY } from './controller.js'

const TEXT = 'operators.facility-report.selectReleaseType'
const FACILITIES_PATH = '/operators/select-facility'
const journey = findJourney('pollutant-release')

async function selectedFacility(request) {
  const selectedId = request.yar.get(SESSION_KEY)
  return selectedId && getFacility(selectedId)
}

function renderPage(request, h, { facility, error }) {
  const language = request.app?.language ?? DEFAULT_LANG
  const text = (key) => translate(language, `${TEXT}.${key}`)
  const errorMessage = error && text('error')

  return h.view('operators/facility-report/select-release-type', {
    pageTitle: text('title'),
    facilityName: facility.name,
    backLink: { href: REPORT_PATH },
    errorSummaryTitle: translate(language, 'common.errorSummaryTitle'),
    errorMessage,
    continueText: text('continue'),
    cancelText: translate(language, 'common.cancel'),
    cancelHref: REPORT_PATH,
    items: journey.forms.map(({ slug }) => ({
      value: slug,
      text: text(`options.${slug}`)
    }))
  })
}

// The "Add" link for pollutant releases lands here: the type chosen picks the
// form (air, water or land) the forms engine runs.
export const selectReleaseTypeController = {
  async handler(request, h) {
    const facility = await selectedFacility(request)
    if (!facility) {
      return h.redirect(FACILITIES_PATH)
    }
    return renderPage(request, h, { facility })
  }
}

export const submitReleaseTypeController = {
  async handler(request, h) {
    const facility = await selectedFacility(request)
    if (!facility) {
      return h.redirect(FACILITIES_PATH)
    }

    const form = journey.forms.find(
      ({ slug }) => slug === request.payload?.releaseType
    )
    if (!form) {
      return renderPage(request, h, { facility, error: true }).code(
        statusCodes.badRequest
      )
    }

    // A new entry starts with no answers, whatever was left from before.
    const { cacheService } = request.server.plugins['forms-engine-plugin']
    await Promise.all(
      journey.forms.map(({ slug }) =>
        cacheService.clearState({ yar: request.yar, params: { slug } })
      )
    )

    return h.redirect(`${journeyPath(journey)}/${form.slug}`)
  }
}
