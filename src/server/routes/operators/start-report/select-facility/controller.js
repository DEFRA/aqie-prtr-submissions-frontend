import { statusCodes } from '#/server/common/constants/status-codes.js'
import { START_PATH } from '#/server/common/constants/operator-paths.js'
import {
  NATIONAL_ID_KEY,
  REPORT_SESSION_KEY
} from '#/server/common/constants/session-keys.js'

export const selectFacilityController = {
  handler(request, h) {
    request.yar.set(NATIONAL_ID_KEY, request.payload.nationalId)
    request.yar.set(REPORT_SESSION_KEY, null)
    return h.redirect(START_PATH).code(statusCodes.seeOther)
  }
}
