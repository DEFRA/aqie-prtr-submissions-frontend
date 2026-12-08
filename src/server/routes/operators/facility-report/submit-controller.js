import { statusCodes } from '#/server/common/constants/status-codes.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { getFacility } from '../facilities/service.js'
import { REPORT_PATH } from '#/server/plugins/forms/journeys.js'
import { FACILITIES_PATH, SESSION_KEY } from './controller.js'
import { hasReportData } from './report-data.js'

const TEXT = 'operators.facility-report.cannotSubmit'
const CANNOT_SUBMIT_PATH = `${REPORT_PATH}/cannot-submit`

export const submitReportController = {
  async handler(request, h) {
    if (!request.yar.get(SESSION_KEY)) {
      return h.redirect(FACILITIES_PATH)
    }

    // Submitting a report with data comes later: until then, back to the report.
    const next = (await hasReportData()) ? REPORT_PATH : CANNOT_SUBMIT_PATH
    return h.redirect(next).code(statusCodes.seeOther)
  }
}

export const cannotSubmitController = {
  async handler(request, h) {
    const selectedId = request.yar.get(SESSION_KEY)
    const facility = selectedId && (await getFacility(selectedId))
    if (!facility) {
      return h.redirect(FACILITIES_PATH)
    }

    const language = request.app?.language ?? DEFAULT_LANG
    const text = (key) => translate(language, `${TEXT}.${key}`)

    return h.view('operators/facility-report/cannot-submit', {
      pageTitle: text('title'),
      facilityName: facility.name,
      body: text('body'),
      returnLink: text('returnLink'),
      returnHref: REPORT_PATH
    })
  }
}
