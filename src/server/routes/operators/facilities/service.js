import { api } from '#/server/common/helpers/api-client.js'

export function getAssignedFacilities({ credential }) {
  return api.get('/assigned-facilities', { credential })
}
