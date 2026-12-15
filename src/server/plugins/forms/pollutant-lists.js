import { createHash } from 'node:crypto'
import { api } from '#/server/common/helpers/api-client.js'
import { getCredential } from '#/server/common/helpers/credential.js'

// The forms engine accepts only GUIDs as list item IDs, and a pollutant's
// number isn't one. This makes the same GUID for the same pollutant every time.
export function toGuid(pollutantId) {
  const hex = createHash('sha1')
    .update(`pollutant:${pollutantId}`)
    .digest('hex')
  const variant = ((Number.parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

// The backend's pollutants as the items of a form list. The answer saved is
// the pollutant's name, as before.
export function toListItems(pollutants) {
  return pollutants.map(({ pollutantId, name }) => ({
    id: toGuid(pollutantId),
    text: name,
    value: name
  }))
}

// Names a list by what is in it, so people who are offered the same
// pollutants share one built form.
export function listKey(items) {
  return createHash('sha1')
    .update(items.map(({ id }) => id).join())
    .digest('hex')
    .slice(0, 12)
}

// The pollutants this report can pick for a section of the report and, for a
// release, its type. The backend works out the facility's extras from the report.
export async function fetchPollutantItems({ reportId, section, mediumCode }) {
  const query = new URLSearchParams({
    reportId,
    section,
    ...(mediumCode && { mediumCode })
  })
  const { pollutants } = await api.get(`/pollutants?${query}`, {
    credential: getCredential()
  })

  return toListItems(pollutants)
}
