import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import {
  REPORT_PATH,
  FACILITIES_PATH
} from '#/server/common/constants/operator-paths.js'
import { getChosenReport } from '../chosen-report.js'

const TEXT = 'operators.facility-report.cannot-submit'

/**
The page saying an empty report can't be submitted.
*/

export const cannotSubmitController = {
  async handler(request, h) {
    const report = await getChosenReport(request)
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH)
    }
    const language = request.app?.language ?? DEFAULT_LANG
    const text = (key) => translate(language, `${TEXT}.${key}`)
    return h.view('operators/facility-report/cannot-submit/index', {
      pageTitle: text('title'),
      facilityName: report.facilityName,
      body: text('body'),
      returnLink: text('returnLink'),
      returnHref: REPORT_PATH
    })
  }
}
