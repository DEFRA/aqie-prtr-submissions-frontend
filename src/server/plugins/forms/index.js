import path from 'node:path'
import formsEngine from '@defra/forms-engine-plugin'
import { config } from '#/config/config.js'
import { context } from '#/config/nunjucks/context/context.js'
import {
  FACILITIES_PATH,
  REPORT_PATH
} from '#/server/common/constants/operator-paths.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import {
  FACILITY_NAME_KEY,
  REPORT_SESSION_KEY
} from '#/server/common/constants/session-keys.js'
import { findJourneyOfPath, journeyPath, journeys } from './journeys.js'
import {
  createFormsService,
  formSubmissionService,
  outputService
} from './services.js'
import { ReportCacheService } from './report-cache-service.js'

// Our templates for the engine's heading and form partials: they add the
// facility caption and the cancel link. They are searched before the engine's own.
const VIEWS_PATH = 'src/server/plugins/forms/views'

// The engine gives every page a Back link except the first, which goes back to
// the page where the type was chosen.
function firstPageBackLink(request) {
  const journey = findJourneyOfPath(request?.path ?? '')
  const firstPath = request?.app?.model?.def?.pages?.[0]?.path
  const isFirstPage = firstPath && `/${request.params?.path}` === firstPath

  return journey && isFirstPage
    ? { href: `${journeyPath(journey)}/select-type` }
    : undefined
}

// The forms engine has its own `t`, so ours must not replace it. The facility
// caption and the cancel link are shown on every form page.
function viewContext(request) {
  const { t, ...rest } = context(request)
  const language = request?.app?.language ?? DEFAULT_LANG

  return {
    ...rest,
    facilityName: request?.yar?.get(FACILITY_NAME_KEY),
    cancelText: translate(language, 'common.cancel'),
    cancelHref: REPORT_PATH,
    backLink: firstPageBackLink(request)
  }
}

// Only reachable with a facility chosen. The engine's own confirmation page is
// skipped: a submitted form goes straight back to the facility report.
function onRequest(request, h) {
  if (!request.yar.get(REPORT_SESSION_KEY)) {
    return h.redirect(FACILITIES_PATH)
  }
  if (request.params.path === 'status') {
    return h.redirect(REPORT_PATH)
  }
  return h.continue
}

// One registration of the forms engine for each journey, each under its own
// URL prefix. They share one cache, which holds the answers until a journey's
// check answers page is submitted and saves the entry. It keeps the answers per
// report, so one facility's answers never show on another's.
export function createForms(server) {
  const root = config.get('root')
  const cache = new ReportCacheService({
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
          path.resolve(root, VIEWS_PATH),
          path.resolve(root, 'node_modules/govuk-frontend/dist'),
          path.resolve(root, 'src/server/common/templates'),
          path.resolve(root, 'src/server/common/components')
        ]
      },
      viewContext,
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
