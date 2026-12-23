import {
  FACILITIES_PATH,
  REPORT_PATH,
  START_PATH
} from '#/server/common/constants/operator-paths.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import { journeyPath, findJourney } from '#/server/plugins/forms/journeys.js'
import { FACILITY_NAME_KEY } from '#/server/common/constants/session-keys.js'
import { getChosenReport } from './chosen-report.js'
import { SECTION_KEYS } from './report-sections.js'

const TEXT = 'operators.facility-report'
// Sections without a form yet keep a placeholder link.
const ADD_HREFS = {
  pollutantReleases: `${journeyPath(findJourney('pollutant-release'))}/select-type`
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

function toViewModel(report, language) {
  const text = (key) => translate(language, `${TEXT}.${key}`)
  return {
    pageTitle: text('title')
      .replace('{name}', () => report.facilityName)
      .replace('{year}', () => report.reportingYear),
    backLink: { href: START_PATH },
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
