import { CacheService } from '@defra/forms-engine-plugin/cache-service.js'
import { SESSION_KEY } from '#/server/routes/operators/facility-report/controller.js'
import { saveDraftPage } from './draft-service.js'
import { findJourneyOfPath } from './journeys.js'

// The backend only accepts plain answer names: the engine's own keys, such as
// $$__referenceNumber, stay in the session.
const ANSWER_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/

export function toAnswers(state) {
  return Object.fromEntries(
    Object.entries(state).filter(([name]) => ANSWER_NAME.test(name))
  )
}

// The forms engine keeps the answers in the session cache. This also sends
// them to the backend each time a page is posted, so the draft report always
// has the answers so far.
export class DraftCacheService extends CacheService {
  async setState(request, state) {
    const saved = await super.setState(request, state)
    const { slug, path: page } = request.params
    const nationalId = request.yar.get(SESSION_KEY)?.nationalId
    const journey = findJourneyOfPath(request.path)

    if (request.method === 'post' && nationalId && journey && page) {
      await saveDraftPage({
        nationalId,
        journey: journey.name,
        form: slug,
        page,
        answers: toAnswers(saved)
      })
    }
    return saved
  }
}
