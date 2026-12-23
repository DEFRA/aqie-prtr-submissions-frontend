import { CacheService } from '@defra/forms-engine-plugin/cache-service.js'
import { REPORT_SESSION_KEY } from '#/server/common/constants/session-keys.js'

// The engine keeps answers per session and form. Adding the report keeps one
// facility's answers apart from another facility's.
export class ReportCacheService extends CacheService {
  Key(request, additionalIdentifier) {
    const key = super.Key(request, additionalIdentifier)
    const reportId = request.yar.get(REPORT_SESSION_KEY)?.reportId ?? ''
    return { ...key, id: `${key.id}:${reportId}` }
  }
}
