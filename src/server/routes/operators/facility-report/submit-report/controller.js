import { statusCodes } from '#/server/common/constants/status-codes.js'
import {
  REPORT_PATH,
  FACILITIES_PATH
} from '#/server/common/constants/operator-paths.js'
import { getChosenReport } from '../chosen-report.js'
import { SECTION_KEYS } from '../report-sections.js'

const CANNOT_SUBMIT_PATH = `${REPORT_PATH}/cannot-submit`

/**
The report page's Submit button. Submitting a report with items comes
later: until then, an empty report goes to the cannot submit page and any
other goes back to the report.
*/

export const submitReportController = {
  async handler(request, h) {
    const report = await getChosenReport(request)
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH).code(statusCodes.seeOther)
    }
    const hasItems = SECTION_KEYS.some((key) => report[key].length > 0)
    return h
      .redirect(hasItems ? REPORT_PATH : CANNOT_SUBMIT_PATH)
      .code(statusCodes.seeOther)
  }
}
