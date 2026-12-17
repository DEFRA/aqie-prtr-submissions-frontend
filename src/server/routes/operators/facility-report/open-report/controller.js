import { statusCodes } from '#/server/common/constants/status-codes.js'
import { getCredential } from '#/server/common/helpers/credential.js'
import { REPORT_PATH } from '#/server/plugins/forms/journeys.js'
import { SESSION_KEY } from '../chosen-report.js'
import { openFacilityReport } from '../service.js'

/**
The facility list's form: the backend opens the chosen facility's report,
creating it the first time, and the report page shows it.
*/

export const openFacilityReportController = {
  async handler(request, h) {
    const { reportId } = await openFacilityReport({
      credential: getCredential(),
      nationalId: request.payload.nationalId
    })
    request.yar.set(SESSION_KEY, { reportId })
    return h.redirect(REPORT_PATH).code(statusCodes.seeOther)
  }
}
