import { statusCodes } from '#/server/common/constants/status-codes.js'
import { getCredential } from '#/server/common/helpers/credential.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import {
  REPORT_PATH,
  journeyPath,
  findJourney
} from '#/server/plugins/forms/journeys.js'
import { getFacilityReport, openFacilityReport } from './service.js'

const TEXT = 'operators.facility-report'
export const FACILITIES_PATH = '/operators/select-facility'
const CANNOT_SUBMIT_PATH = `${REPORT_PATH}/cannot-submit`

// The report chosen on the facility list: its ID, and the National ID the
// forms save their answers under. They stay on the server, never in a URL.
export const SESSION_KEY = 'facilityReport'
// Forms pages show the name as a caption without asking the backend again.
export const FACILITY_NAME_KEY = 'selectedFacilityName'
// The backend's names for the report's three lists of items.
const SECTION_KEYS = [
  'pollutantReleases',
  'pollutantTransfers',
  'wasteTransfers'
]
// Sections without a form yet keep a placeholder link.
const ADD_HREFS = {
  pollutantReleases: `${journeyPath(findJourney('pollutant-release'))}/select-type`
}
/**
The facility list's form: the backend opens the chosen facility's report,
creating it the first time, and the report page shows it.
*/

export const openFacilityReportController = {
  async handler(request, h) {
    const { reportId } = await openFacilityReport({
      credential: getCredential(),
      nationalId: request.payload.nationalId
    })
    request.yar.set(SESSION_KEY, {
      reportId,
      nationalId: request.payload.nationalId
    })
    return h.redirect(REPORT_PATH).code(statusCodes.seeOther)
  }
}

/**
The report page, for the report chosen on the facility list.
*/

export const facilityReportController = {
  async handler(request, h) {
    const report = await getChosenReport(request)
    // A submitted report can't be changed: the list shows its status.
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH)
    }
    request.yar.set(FACILITY_NAME_KEY, report.facilityName)
    const language = request.app?.language ?? DEFAULT_LANG
    return h.view(
      'operators/facility-report/index',
      toViewModel(report, language)
    )
  }
}

/**
The report page's Submit button. Submitting a report with items comes
later: until then, an empty report goes to the cannot submit page and any
other goes back to the report.
*/

export const submitReportController = {
  async handler(request, h) {
    const report = await getChosenReport(request)
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH).code(statusCodes.seeOther)
    }
    const hasItems = SECTION_KEYS.some((key) => report[key].length > 0)
    return h
      .redirect(hasItems ? REPORT_PATH : CANNOT_SUBMIT_PATH)
      .code(statusCodes.seeOther)
  }
}

/**
The page saying an empty report can't be submitted.
*/

export const cannotSubmitController = {
  async handler(request, h) {
    const report = await getChosenReport(request)
    if (!report?.isEditable) {
      return h.redirect(FACILITIES_PATH)
    }
    const language = request.app?.language ?? DEFAULT_LANG
    const text = (key) => translate(language, `${TEXT}.cannotSubmit.${key}`)
    return h.view('operators/facility-report/cannot-submit', {
      pageTitle: text('title'),
      facilityName: report.facilityName,
      body: text('body'),
      returnLink: text('returnLink'),
      returnHref: REPORT_PATH
    })
  }
}
// The report chosen on the facility list, from the backend, or null when
// none has been chosen in this session.
export async function getChosenReport(request) {
  const reportId = request.yar.get(SESSION_KEY)?.reportId
  return reportId
    ? getFacilityReport({ credential: getCredential(), reportId })
    : null
}
function toViewModel(report, language) {
  const text = (key) => translate(language, `${TEXT}.${key}`)
  return {
    pageTitle: text('title')
      .replace('{name}', () => report.facilityName)
      .replace('{year}', () => report.reportingYear),
    backLink: { href: FACILITIES_PATH },
    intro: text('intro'),
    sections: SECTION_KEYS.map((key) => ({
      title: text(`sections.${key}.title`),
      emptyText: text(`sections.${key}.empty`),
      addText: text('add'),
      addHref: ADD_HREFS[key] ?? '#'
    })),
    noDataSummary: text('noDataSummary'),
    noDataText: text('noDataText'),
    submitText: text('submit'),
    saveAndReturnText: text('saveAndReturn'),
    saveAndReturnHref: FACILITIES_PATH,
    submitHref: `${REPORT_PATH}/submit`
  }
}
