import path from 'node:path'
import formsEngine from '@defra/forms-engine-plugin'
import { config } from '#/config/config.js'
import { context } from '#/config/nunjucks/context/context.js'
import { DEFAULT_LANG } from '#/server/common/helpers/i18n.js'
import { SESSION_KEY } from '#/server/routes/operators/facility-report/controller.js'
import { DraftCacheService } from './draft-cache-service.js'
import { REPORT_PATH, journeyPath, journeys } from './journeys.js'
import {
  createFormsService,
  formSubmissionService,
  outputService
} from './services.js'

const FACILITIES_PATH = '/operators/select-facility'

// The forms engine has its own `t`, so ours must not replace it.
const viewContext = ({ t, ...rest } = {}) => rest

// Only reachable with a facility chosen. The engine's own confirmation page is
// skipped: a submitted form goes straight back to the facility report.
function onRequest(request, h) {
  if (!request.yar.get(SESSION_KEY)) {
    return h.redirect(FACILITIES_PATH)
  }
  if (request.params.path === 'status') {
    return h.redirect(REPORT_PATH)
  }
  return h.continue
}

// One registration of the forms engine for each journey, each under its own
// URL prefix. They share one cache, which saves every page to the backend.
export function createForms(server) {
  const root = config.get('root')
  const cache = new DraftCacheService({
    server,
    cacheName: config.get('session.cache.name')
  })

  return journeys.map((journey) => ({
    plugin: formsEngine,
    options: {
      cache,
      baseUrl: config.get('appBaseUrl'),
      nunjucks: {
        baseLayoutPath: 'layouts/page.njk',
        paths: [
          path.resolve(root, 'node_modules/govuk-frontend/dist'),
          path.resolve(root, 'src/server/common/templates'),
          path.resolve(root, 'src/server/common/components')
        ]
      },
      viewContext: (request) => viewContext(context(request)),
      getLanguage: (request) => request.app?.language ?? DEFAULT_LANG,
      onRequest,
      services: {
        formsService: createFormsService(journey),
        formSubmissionService,
        outputService
      }
    },
    routes: { prefix: journeyPath(journey) }
  }))
}
