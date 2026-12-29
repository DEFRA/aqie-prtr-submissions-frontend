import { CacheService } from '@defra/forms-engine-plugin/cache-service.js'
import { REPORT_SESSION_KEY } from '#/server/common/constants/session-keys.js'

// The engine keeps answers per session and form. Adding the report keeps one
// facility's answers apart from another facility's.
export class ReportCacheService extends CacheService {
  // The engine names this method Key, which Sonar's naming rule rejects, so it
  // is the one name that cannot change.
  Key /* NOSONAR */(request, additionalIdentifier) {
    const key = super.Key(request, additionalIdentifier)
    const reportId = request.yar.get(REPORT_SESSION_KEY)?.reportId ?? ''
    return { ...key, id: `${key.id}:${reportId}` }
  }
}
