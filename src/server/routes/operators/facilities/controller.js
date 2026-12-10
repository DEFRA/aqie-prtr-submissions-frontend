import { getCredential } from '#/server/common/helpers/credential.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { getAssignedFacilities } from './service.js'

const TEXT = 'operators.facilities'
// The backend's report statuses this page shows. Rejected and approved come
// when review is switched on. Any other status shows no text.

const SHOWN_STATUSES = new Set(['not-started', 'in-progress', 'submitted'])

// The statuses whose report the operator can open.
const OPENABLE_STATUSES = new Set(['not-started', 'in-progress'])

function toViewModel({ nationalId, facilityName, status }, language) {
  const isShown = SHOWN_STATUSES.has(status)
  return {
    nationalId,
    facilityName,
    status: isShown ? status : null,
    statusText: isShown ? translate(language, `${TEXT}.status.${status}`) : '',
    canOpen: OPENABLE_STATUSES.has(status)
  }
}
/**
The facility list: the facilities the signed-in person reports on, each
with its report status.
*/
export const facilitiesController = {
  async handler(request, h) {
    const language = request.app?.language ?? DEFAULT_LANG
    const { facilities } = await getAssignedFacilities({
      credential: getCredential()
    })
    return h.view('operators/facilities/index', {
      pageTitle: translate(language, `${TEXT}.title`),
      listCorrectHeading: translate(language, `${TEXT}.listCorrectHeading`),
      missingFacilityLink: translate(language, `${TEXT}.missingFacilityLink`),
      facilityYouAreNoteResponsible: translate(
        language,
        `${TEXT}.facilityYouAreNoteResponsible`
      ),
      noFacilities: translate(language, `${TEXT}.noFacilities`),
      facilities: facilities.map((facility) => toViewModel(facility, language))
    })
  }
}
