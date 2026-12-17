import { AsyncLocalStorage } from 'node:async_hooks'
import { SESSION_KEY } from '#/server/routes/operators/facility-report/chosen-report.js'
import { journeyPath, journeys } from './journeys.js'

const FACILITIES_PATH = '/operators/select-facility'

const storage = new AsyncLocalStorage()

// The request being handled. The forms engine asks the forms service for a
// form without passing the request, and the pollutants a form offers depend
// on the report being filled in.
export const currentRequest = () => storage.getStore()?.request

const isFormsPath = (path) =>
  journeys.some((journey) => path.startsWith(`${journeyPath(journey)}/`))

export const requestContext = {
  plugin: {
    name: 'forms-request-context',
    register(server) {
      // Wraps the request's lifecycle, as @defra/hapi-tracing does for the
      // trace ID: enterWith doesn't reach the lifecycle once that plugin has
      // wrapped it.
      server.ext('onRequest', (request, h) => {
        const lifecycle = request._lifecycle.bind(request)
        request._lifecycle = () => storage.run({ request }, lifecycle)
        return h.continue
      })

      // The forms are built for the chosen report, so a form page without one
      // goes back to the list before the form is looked for.
      server.ext('onPreHandler', (request, h) => {
        if (isFormsPath(request.path) && !request.yar.get(SESSION_KEY)) {
          return h.redirect(FACILITIES_PATH).takeover()
        }
        return h.continue
      })
    }
  }
}
