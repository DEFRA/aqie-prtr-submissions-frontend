import { journeyPath, journeys } from './journeys.js'

// The engine sends people back to /summary after a Change link, but our
// summary page is /check-answers. The engine can't redirect it: it answers
// not found for a page the form doesn't have, before our onRequest runs.
export const summaryRedirect = {
  plugin: {
    name: 'forms-summary-redirect',
    register(server) {
      server.route(
        journeys.map((journey) => ({
          method: 'GET',
          path: `${journeyPath(journey)}/{slug}/summary`,
          handler: (request, h) =>
            h.redirect(
              `${journeyPath(journey)}/${request.params.slug}/check-answers`
            )
        }))
      )
    }
  }
}
