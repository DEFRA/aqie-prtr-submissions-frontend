import path from 'node:path'
import formsEngine from '@defra/forms-engine-plugin'
import { config } from '#/config/config.js'
import { context } from '#/config/nunjucks/context/context.js'
import { DEFAULT_LANG } from '#/server/common/helpers/i18n.js'
import { SESSION_KEY } from '#/server/routes/operators/facility-report/controller.js'
import {
  createFormsService,
  formSubmissionService,
  outputService
} from './services.js'

export const FORMS_PREFIX = '/operators/facility-report'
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
    return h.redirect(FORMS_PREFIX)
  }
  return h.continue
}

export function createForms() {
  const root = config.get('root')

  return {
    plugin: formsEngine,
    options: {
      cache: config.get('session.cache.name'),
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
        formsService: createFormsService(),
        formSubmissionService,
        outputService
      }
    },
    routes: { prefix: FORMS_PREFIX }
  }
}
