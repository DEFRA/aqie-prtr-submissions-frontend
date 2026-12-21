import { getCredential } from '#/server/common/helpers/credential.js'
import { getFacilityReport } from './service.js'

export const FACILITIES_PATH = '/operators/select-facility'

// The report chosen on the facility list. Its ID stays on the server, never in a URL.
export const SESSION_KEY = 'facilityReport'
export const NATIONAL_ID_KEY = 'selectedNationalId'
// Forms pages show the name as a caption without asking the backend again.
export const FACILITY_NAME_KEY = 'selectedFacilityName'

// The report chosen on the facility list, from the backend, or null when
// none has been chosen in this session.
export async function getChosenReport(request) {
  const reportId = request.yar.get(SESSION_KEY)?.reportId
  return reportId
    ? getFacilityReport({ credential: getCredential(), reportId })
    : null
}
