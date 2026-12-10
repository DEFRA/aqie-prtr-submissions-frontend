import { api } from '#/server/common/helpers/api-client.js'
/**
Opens the facility's report for the open reporting year. The backend
creates it the first time and returns the same one after that.
@param {{ credential: string | null, nationalId: string }} options
@returns {Promise<{ reportId: string }>}
*/
export function openFacilityReport({ credential, nationalId }) {
  return api.post('/facility-reports', { nationalId }, { credential })
}
/**
Reads one report, for the report pages.
@param {{ credential: string | null, reportId: string }} options
@returns {Promise<object>} `{ reportingYear, facilityName, isEditable,
pollutantReleases, pollutantTransfers, wasteTransfers }`
*/
export function getFacilityReport({ credential, reportId }) {
  return api.get(`/facility-reports/${encodeURIComponent(reportId)}`, {
    credential
  })
}
