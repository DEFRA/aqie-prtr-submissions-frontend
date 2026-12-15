import { api } from '#/server/common/helpers/api-client.js'
import { getCredential } from '#/server/common/helpers/credential.js'

// Names of the engine's own state, such as $$__referenceNumber, start with
// something other than a letter. Only the answers to the form's questions
// are sent to the backend.
const ANSWER_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/

export function toAnswers(state) {
  return Object.fromEntries(
    Object.entries(state).filter(([name]) => ANSWER_NAME.test(name))
  )
}

// Saves a completed entry into the facility's report, once its check answers
// page is submitted. The backend checks the answers against the journey's schema.
export function saveEntry({ reportId, journey, form, answers }) {
  return api.post(
    `/facility-reports/${encodeURIComponent(reportId)}/entries/${journey}`,
    { form, answers },
    { credential: getCredential() }
  )
}
