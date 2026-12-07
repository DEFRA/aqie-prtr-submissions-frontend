import { FORMS_PREFIX } from '#/server/plugins/forms/index.js'
import { SESSION_KEY } from './controller.js'

// The "Add" link lands here: clear any half-finished answers, then let the
// forms engine send the user to the first page of the form.
export function startFormController(slug) {
  return {
    async handler(request, h) {
      if (!request.yar.get(SESSION_KEY)) {
        return h.redirect('/operators/select-facility')
      }

      const { cacheService } = request.server.plugins['forms-engine-plugin']
      await cacheService.clearState({ yar: request.yar, params: { slug } })

      return h.redirect(`${FORMS_PREFIX}/${slug}`)
    }
  }
}
