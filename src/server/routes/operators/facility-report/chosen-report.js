import { getCredential } from '#/server/common/helpers/credential.js'
import { REPORT_SESSION_KEY } from '#/server/common/constants/session-keys.js'
import { getFacilityReport } from './service.js'

// The report chosen on the facility list, from the backend, or null when
// none has been chosen in this session.
export async function getChosenReport(request) {
  const reportId = request.yar.get(REPORT_SESSION_KEY)?.reportId
  return reportId
    ? getFacilityReport({ credential: getCredential(), reportId })
    : null
}
