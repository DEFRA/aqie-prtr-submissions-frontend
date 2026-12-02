import { api } from '#/server/common/helpers/api-client.js'

export function getFacilities() {
  return api.get('/facilities')
}

export async function getFacility(id) {
  const facilities = await getFacilities()
  return facilities.find((facility) => facility.id === id)
}
