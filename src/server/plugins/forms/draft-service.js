import { api } from '#/server/common/helpers/api-client.js'
import { getCredential } from '#/server/common/helpers/credential.js'

// Saves a form's answers into the facility's draft report, once per page.
export function saveDraftPage({ nationalId, journey, form, page, answers }) {
  return api.put(
    `/draft-facility-reports/${encodeURIComponent(nationalId)}/${journey}/${form}`,
    { page, answers },
    { credential: getCredential() }
  )
}
