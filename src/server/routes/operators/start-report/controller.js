import { getCredential } from '#/server/common/helpers/credential.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { NATIONAL_ID_KEY } from '#/server/routes/operators/facility-report/chosen-report.js'
import { getAssignedFacilities } from '#/server/routes/operators/facilities/service.js'
import { isInProgress, isSubmitted } from './report-status.js'

const TEXT = 'operators.start-report'
const START_PATH = '/operators/start-report'
const FACILITIES_PATH = '/operators/select-facility'
const NOT_RESPONSIBLE_PATH = '/operators/facilities/not-responsible'
// The page for a report already sent is not built yet.
const SUBMITTED_PATH = '/operators/submitted'
// The backend's address fields, in the order they are shown.
const ADDRESS_FIELDS = [
  'buildingNumber',
  'streetName',
  'cityName',
  'countyName',
  'postcode'
]

const toAddressLines = (address) =>
  ADDRESS_FIELDS.map((field) => address?.[field]).filter(Boolean)

export const startReportController = {
  async handler(request, h) {
    const nationalId = request.yar.get(NATIONAL_ID_KEY)
    if (!nationalId) {
      return h.redirect(FACILITIES_PATH)
    }

    const { reportingYear, facilities } = await getAssignedFacilities({
      credential: getCredential()
    })
    const facility = facilities.find((item) => item.nationalId === nationalId)
    if (!facility) {
      return h.redirect(FACILITIES_PATH)
    }
    if (isSubmitted(facility.status)) {
      return h.redirect(SUBMITTED_PATH)
    }

    const language = request.app?.language ?? DEFAULT_LANG
    const text = (key) => translate(language, `${TEXT}.${key}`)

    return h.view('operators/start-report/index', {
      pageTitle: text('title'),
      facilityName: facility.facilityName,
      addressLines: toAddressLines(facility.address),
      intro: text('intro').replace('{year}', () => reportingYear),
      reportForHeading: text('reportForHeading'),
      startText: text(isInProgress(facility.status) ? 'continue' : 'start'),
      startHref: START_PATH,
      nationalId,
      notResponsibleText: text('notResponsible'),
      notResponsibleHref: NOT_RESPONSIBLE_PATH,
      backLink: { href: FACILITIES_PATH }
    })
  }
}
