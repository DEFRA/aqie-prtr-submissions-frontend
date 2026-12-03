import { getCredential } from '#/server/common/helpers/credential.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { getAssignedFacilities } from './service.js'

const TEXT = 'operators.facilities'

// The backend's report statuses this page shows: the tag colour (none means
// plain text) and whether the operator can open the report. Rejected and
// approved come when review is switched on (D-137). Any other status shows no
// text and no link.
const STATUSES = {
  'not-started': { tagClass: null, isLinked: true },
  'in-progress': { tagClass: 'govuk-tag--yellow', isLinked: true },
  submitted: { tagClass: 'govuk-tag--blue', isLinked: false }
}

// Items follow the govukTaskList macro params.
const ITEM_CLASSES = 'govuk-!-padding-top-4 govuk-!-padding-bottom-4'

function toViewModel({ nationalId, facilityName, status }, language) {
  const shown = STATUSES[status]
  const text = shown ? translate(language, `${TEXT}.status.${status}`) : ''

  return {
    title: { text: facilityName },
    href: shown?.isLinked
      ? `/operators/facility-report?facilityId=${encodeURIComponent(nationalId)}`
      : null,
    classes: ITEM_CLASSES,
    status: shown?.tagClass
      ? { tag: { text, classes: shown.tagClass } }
      : { text }
  }
}

export const facilitiesController = {
  async handler(request, h) {
    const language = request.app?.language ?? DEFAULT_LANG
    const { facilities } = await getAssignedFacilities({
      credential: getCredential()
    })

    return h.view('operators/facilities/index', {
      pageTitle: translate(language, `${TEXT}.title`),
      caption: translate(language, `${TEXT}.caption`),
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
