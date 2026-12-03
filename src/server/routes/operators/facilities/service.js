import { api } from '#/server/common/helpers/api-client.js'
import { getCredential } from '#/server/common/helpers/credential.js'

export function getAssignedFacilities({ credential }) {
  return api.get('/assigned-facilities', { credential })
}

export async function getFacility(id) {
  const { facilities } = await getAssignedFacilities({
    credential: getCredential()
  })
  const facility = facilities.find(({ nationalId }) => nationalId === id)
  return facility && { id: facility.nationalId, name: facility.facilityName }
}
