import Boom from '@hapi/boom'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'
import {
  REPORT_PATH,
  journeyPath,
  findJourney
} from '#/server/plugins/forms/journeys.js'
import { getFacility } from '../facilities/service.js'

const TEXT = 'operators.facility-report'
export const FACILITIES_PATH = '/operators/select-facility'
export const SESSION_KEY = 'selectedFacilityId'
// Forms pages show the name as a caption without asking the backend again.
export const FACILITY_NAME_KEY = 'selectedFacilityName'
const REPORTING_YEAR = 2026
const SECTION_KEYS = [
  'pollutantReleases',
  'pollutantTransfers',
  'wasteTransfers'
]
// Sections without a form yet keep a placeholder link.
const ADD_HREFS = {
  pollutantReleases: `${journeyPath(findJourney('pollutant-release'))}/select-type`
}

// ?facilityId=... stores the chosen facility in the session and redirects to the clean URL.
export const facilityReportController = {
  async handler(request, h) {
    const { facilityId } = request.query

    if (facilityId) {
      const facility = await getFacility(facilityId)
      if (!facility) {
        throw Boom.notFound('Facility not found')
      }
      request.yar.set(SESSION_KEY, facilityId)
      request.yar.set(FACILITY_NAME_KEY, facility.name)
      return h.redirect(REPORT_PATH)
    }

    const selectedId = request.yar.get(SESSION_KEY)
    const facility = selectedId && (await getFacility(selectedId))
    if (!facility) {
      return h.redirect(FACILITIES_PATH)
    }

    const language = request.app?.language ?? DEFAULT_LANG
    const text = (key) => translate(language, `${TEXT}.${key}`)

    return h.view('operators/facility-report/index', {
      pageTitle: text('title')
        .replace('{name}', facility.name)
        .replace('{year}', REPORTING_YEAR),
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
    })
  }
}
