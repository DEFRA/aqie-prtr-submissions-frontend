import path from 'node:path'
import Boom from '@hapi/boom'
import { config } from '#/config/config.js'
import { getListItems } from './list-items.js'
import { loadFormDefinition } from './load-form.js'

const now = new Date()
const author = { id: 'prtr-submissions-frontend', displayName: 'PRTR' }
const stamp = {
  createdAt: now,
  createdBy: author,
  updatedAt: now,
  updatedBy: author
}

// The forms engine only submits a live form when it has a notification email,
// but nothing is emailed: outputService below does nothing.
const metadata = {
  organisation: 'Defra',
  teamName: 'PRTR',
  teamEmail: 'prtr@defra.gov.uk',
  notificationEmail: 'prtr@defra.gov.uk',
  ...stamp,
  live: stamp
}

const FORMS_DIR = 'src/server/routes/operators/facility-report/forms'

// Forms load on first use, not at startup, so the frontend can start while the
// backend (which supplies some lists) is down. A failed load is retried.
export function createFormsService({ name, forms }) {
  const dir = path.resolve(config.get('root'), FORMS_DIR, name)
  const definitions = new Map()

  const find = (match, label) => {
    const form = forms.find(match)
    if (!form) {
      throw Boom.notFound(`Form '${label}' not found`)
    }
    return form
  }
  const toMetadata = ({ variables, ...form }) => ({ ...metadata, ...form })

  return {
    getFormMetadata: async (slug) =>
      toMetadata(find((form) => form.slug === slug, slug)),
    getFormMetadataById: async (id) =>
      toMetadata(find((form) => form.id === id, id)),
    getFormDefinition: (id) => {
      if (!definitions.has(id)) {
        const { variables } = find((form) => form.id === id, id)
        const definition = loadFormDefinition(dir, {
          getListItems,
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

export const outputService = {
  submit: async () => {}
}
