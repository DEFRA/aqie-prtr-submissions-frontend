import { createHash } from 'node:crypto'
import { api } from '#/server/common/helpers/api-client.js'
import { getCredential } from '#/server/common/helpers/credential.js'

const HASH = 'sha256'
// How much of a hash names a list: enough that two lists don't share a name.
const LIST_KEY_LENGTH = 12
// A GUID is 8-4-4-4-12 hex digits. These are the digits taken from the hash.
const GUID_PARTS = /^(.{8})(.{4})(.{3})(.{3})(.{12})/
// Version 5 (named), and variant 8 as the GUID format requires.
const GUID_VERSION = '5'
const GUID_VARIANT = '8'

// The forms engine accepts only GUIDs as list item IDs, and a pollutant's
// number isn't one. This makes the same GUID for the same pollutant every time.
export function toGuid(pollutantId) {
  const hex = createHash(HASH).update(`pollutant:${pollutantId}`).digest('hex')
  const [, first, second, third, fourth, last] = GUID_PARTS.exec(hex)
  return `${first}-${second}-${GUID_VERSION}${third}-${GUID_VARIANT}${fourth}-${last}`
}

// The backend's pollutants as the items of a form list. The name is shown and
// the pollutant's ID is the answer saved, so the list's type is number.
export function toListItems(pollutants) {
  return pollutants.map(({ pollutantId, name }) => ({
    id: toGuid(pollutantId),
    text: name,
    value: pollutantId
  }))
}

// Names a list by what is in it, so people who are offered the same
// pollutants share one built form.
export function listKey(items) {
  return createHash(HASH)
    .update(items.map(({ id }) => id).join())
    .digest('hex')
    .slice(0, LIST_KEY_LENGTH)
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
