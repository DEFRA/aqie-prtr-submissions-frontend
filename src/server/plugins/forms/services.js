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

export const forms = [
  {
    id: '3c1b5e0e-6a53-4f0a-9d6c-4f2a7a1b8c01',
    slug: 'pollutant-release',
    title: 'Add a pollutant release',
    folder: 'pollutant-release'
  }
]

// Forms load on first use, not at startup, so the frontend can start while the
// backend (which supplies some lists) is down. A failed load is retried.
export function createFormsService() {
  const formsDir = path.resolve(config.get('root'), FORMS_DIR)
  const definitions = new Map()
  const find = (match) => forms.find(match)

  const toMetadata = ({ folder, ...form }) => ({ ...metadata, ...form })
  const getMetadata = async (match, label) => {
    const form = find(match)
    if (!form) {
      throw Boom.notFound(`Form '${label}' not found`)
    }
    return toMetadata(form)
  }

  return {
    getFormMetadata: (slug) => getMetadata((f) => f.slug === slug, slug),
    getFormMetadataById: (id) => getMetadata((f) => f.id === id, id),
    getFormDefinition: (id) => {
      if (!definitions.has(id)) {
        const { folder } = find((f) => f.id === id)
        const definition = loadFormDefinition(path.join(formsDir, folder), {
          getListItems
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
