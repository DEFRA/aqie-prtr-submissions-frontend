import path from 'node:path'
import Boom from '@hapi/boom'
import { config } from '#/config/config.js'
import { SESSION_KEY } from '#/server/routes/operators/facility-report/chosen-report.js'
import { saveEntry, toAnswers } from './entry-service.js'
import { fetchPollutantItems, listKey } from './pollutant-lists.js'
import { findJourneyOfPath } from './journeys.js'
import { loadFormDefinition } from './load-form.js'
import { currentRequest } from './request-context.js'

const now = new Date()
const author = { id: 'prtr-submissions-frontend', displayName: 'PRTR' }
const stamp = {
  createdAt: now,
  createdBy: author,
  updatedAt: now,
  updatedBy: author
}

// The forms engine only submits a live form when it has a notification email,
// but nothing is emailed: outputService below saves the entry instead.
const metadata = {
  organisation: 'Defra',
  teamName: 'PRTR',
  teamEmail: 'prtr@defra.gov.uk',
  notificationEmail: 'prtr@defra.gov.uk',
  ...stamp,
  live: stamp
}

// Where a person's offered pollutant lists are kept in their session.
const OFFERED_LISTS_KEY = 'offeredPollutantLists'
const KEY_SEPARATOR = '~'

const FORMS_DIR = 'src/server/routes/operators/facility-report/forms'

// Forms load on first use, not at startup, so the frontend can start while the
// backend (which supplies some lists) is down. A failed load is retried.
//
// A journey with a pollutant section offers the pollutants the backend names
// for the report being filled in, and these differ between facilities. A form
// is therefore built for each distinct list: its ID is the form's ID and the
// list's key, and people offered the same list share it. The key of the list
// a person was offered is kept in their session.
export function createFormsService(
  { name, forms, pollutantSection },
  { getRequest = currentRequest } = {}
) {
  const dir = path.resolve(config.get('root'), FORMS_DIR, name)
  const definitions = new Map()
  const lists = new Map()

  const find = (match, label) => {
    const form = forms.find(match)
    if (!form) {
      throw Boom.notFound(`Form '${label}' not found`)
    }
    return form
  }
  const toMetadata = ({ variables, mediumCode, ...form }, id = form.id) => ({
    ...metadata,
    ...form,
    id
  })

  // The key of the pollutants offered for this form to the person making the
  // request. They are fetched the first time, then kept for their session.
  async function offeredListKey({ mediumCode }) {
    const request = getRequest()
    const reportId = request.yar.get(SESSION_KEY).reportId
    const kept = request.yar.get(OFFERED_LISTS_KEY) ?? {}
    const listName = mediumCode ?? pollutantSection
    const keptKey = kept[listName]

    if (keptKey && lists.has(keptKey)) {
      return keptKey
    }
    const items = await fetchPollutantItems({
      reportId,
      section: pollutantSection,
      mediumCode
    })
    const key = listKey(items)
    lists.set(key, items)
    request.yar.set(OFFERED_LISTS_KEY, { ...kept, [listName]: key })
    return key
  }

  async function metadataOf(form) {
    return pollutantSection
      ? toMetadata(
          form,
          `${form.id}${KEY_SEPARATOR}${await offeredListKey(form)}`
        )
      : toMetadata(form)
  }

  return {
    getFormMetadata: async (slug) =>
      metadataOf(find((form) => form.slug === slug, slug)),
    getFormMetadataById: async (id) =>
      toMetadata(
        find((form) => form.id === id.split(KEY_SEPARATOR)[0], id),
        id
      ),
    getFormDefinition: (id) => {
      if (!definitions.has(id)) {
        const [formId, key] = id.split(KEY_SEPARATOR)
        const { variables } = find((form) => form.id === formId, id)
        const definition = loadFormDefinition(dir, {
          getListItems: async () => lists.get(key),
          variables
        }).catch((error) => {
          definitions.delete(id)
          throw error
        })
        definitions.set(id, definition)
      }
      return definitions.get(id)
    },
    getFormSecret: async () => ''
  }
}

// Mock until the backend accepts submissions: the answers are not sent anywhere.
export const formSubmissionService = {
  persistFiles: async () => ({}),
  submit: async () => ({
    message: 'Form submitted',
    result: { files: { main: '', repeaters: {} } }
  })
}

// The engine calls this when the check answers page is submitted, in place
// of sending an email. It saves the entry into the facility's report. Only the
// answers to the pages the person went through are sent.
export const outputService = {
  submit: async (context, request) => {
    await saveEntry({
      reportId: request.yar.get(SESSION_KEY)?.reportId,
      journey: findJourneyOfPath(request.path).name,
      form: request.params.slug,
      answers: toAnswers(context.relevantState)
    })
  }
}
