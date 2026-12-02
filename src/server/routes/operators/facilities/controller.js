import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { getFacilities } from './service.js'

const TEXT = 'operators.facilities'

// Tag colour per status; statuses without an entry render as plain text.
const TAG_CLASSES = {
  'report-in-progress': 'govuk-tag--yellow',
  'report-submitted': 'govuk-tag--blue'
}

// Only these statuses can be opened by the operator; any new status is unlinked by default.
const LINKED_STATUSES = new Set(['not-started', 'report-in-progress'])

// Items follow the govukTaskList macro params.
const ITEM_CLASSES = 'govuk-!-padding-top-4 govuk-!-padding-bottom-4'

function toViewModel(facility, language) {
  const text = translate(language, `${TEXT}.status.${facility.status}`)
  const tagClass = TAG_CLASSES[facility.status]

  return {
    title: { text: facility.name },
    href: LINKED_STATUSES.has(facility.status)
      ? `/operators/facility-report?facilityId=${encodeURIComponent(facility.id)}`
      : null,
    classes: ITEM_CLASSES,
    status: tagClass ? { tag: { text, classes: tagClass } } : { text }
  }
}

export const facilitiesController = {
  async handler(request, h) {
    const language = request.app?.language ?? DEFAULT_LANG
    const facilities = await getFacilities()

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
