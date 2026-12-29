import { statusCodes } from '#/server/common/constants/status-codes.js'
import {
  FACILITIES_PATH,
  REPORT_PATH
} from '#/server/common/constants/operator-paths.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { findJourney, journeyPath } from '#/server/plugins/forms/journeys.js'
import { getChosenReport } from '../chosen-report.js'

const TEXT = 'operators.facility-report.select-release-type'
const journey = findJourney('pollutant-release')

function renderPage(request, h, { report, error }) {
  const language = request.app?.language ?? DEFAULT_LANG
  const text = (key) => translate(language, `${TEXT}.${key}`)
  const errorMessage = error && text('error')

  return h.view('operators/facility-report/select-release-type/index', {
    pageTitle: text('title'),
    facilityName: report.facilityName,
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
    const report = await getChosenReport(request)
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH)
    }
    return renderPage(request, h, { report })
  }
}

export const submitReleaseTypeController = {
  async handler(request, h) {
    const report = await getChosenReport(request)
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH)
    }

    const form = journey.forms.find(
      ({ slug }) => slug === request.payload?.releaseType
    )
    if (!form) {
      return renderPage(request, h, { report, error: true }).code(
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
