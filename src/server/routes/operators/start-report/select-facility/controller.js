import { statusCodes } from '#/server/common/constants/status-codes.js'
import {
  NATIONAL_ID_KEY,
  SESSION_KEY
} from '#/server/routes/operators/facility-report/chosen-report.js'

export const selectFacilityController = {
  handler(request, h) {
    request.yar.set(NATIONAL_ID_KEY, request.payload.nationalId)
    request.yar.set(SESSION_KEY, null)
    return h.redirect('/operators/start-report').code(statusCodes.seeOther)
  }
}
