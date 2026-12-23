import Joi from 'joi'

import { modules } from '#/config/modules.js'
import { START_PATH } from '#/server/common/constants/operator-paths.js'
import { facilitiesController } from './facilities/controller.js'
import { cannotSubmitController } from './facility-report/cannot-submit/controller.js'
import { facilityReportController } from './facility-report/controller.js'
import { openFacilityReportController } from './facility-report/open-report/controller.js'
import {
  selectReleaseTypeController,
  submitReleaseTypeController
} from './facility-report/select-release-type/controller.js'
import { submitReportController } from './facility-report/submit-report/controller.js'
import { missingFacilityController } from './missing-facility/controller.js'
import { notResponsibleController } from './not-responsible/controller.js'
import { selectFacilityController } from './start-report/select-facility/controller.js'
import { startReportController } from './start-report/controller.js'

const prefix = 'operators'
// The backend's limit for a National ID.
const MAX_NATIONAL_ID_LENGTH = 100

// Both forms post the chosen facility's National ID.
const nationalIdPayload = {
  validate: {
    payload: Joi.object({
      nationalId: Joi.string().trim().max(MAX_NATIONAL_ID_LENGTH).required()
    })
  }
}

// The start report page is served under the operators prefix and at /start-report.
const startReportPaths = [START_PATH, '/start-report']

const facilityListRoutes = [
  {
    method: 'GET',
    path: `/${prefix}`,
    handler: (_request, h) => h.redirect(modules[prefix].startPath)
  },
  {
    method: 'GET',
    path: `/${prefix}/select-facility`,
    ...facilitiesController
  },
  {
    method: 'POST',
    path: `/${prefix}/facility-report`,
    options: nationalIdPayload,
    ...selectFacilityController
  },
  {
    method: 'GET',
    path: `/${prefix}/facilities/missing`,
    ...missingFacilityController
  },
  {
    method: 'GET',
    path: `/${prefix}/facilities/not-responsible`,
    ...notResponsibleController
  }
]

const startReportRoutes = startReportPaths.flatMap((path) => [
  { method: 'GET', path, ...startReportController },
  {
    method: 'POST',
    path,
    options: nationalIdPayload,
    ...openFacilityReportController
  }
])

const facilityReportRoutes = [
  {
    method: 'GET',
    path: `/${prefix}/facility-report`,
    ...facilityReportController
  },
  {
    method: 'POST',
    path: `/${prefix}/facility-report/submit`,
    ...submitReportController
  },
  {
    method: 'GET',
    path: `/${prefix}/facility-report/cannot-submit`,
    ...cannotSubmitController
  },
  {
    method: 'GET',
    path: `/${prefix}/facility-report/pollutant-release/select-type`,
    ...selectReleaseTypeController
  },
  {
    method: 'POST',
    path: `/${prefix}/facility-report/pollutant-release/select-type`,
    ...submitReleaseTypeController
  }
]

export const operators = {
  plugin: {
    name: prefix,
    register(server) {
      server.route([
        ...facilityListRoutes,
        ...startReportRoutes,
        ...facilityReportRoutes
      ])
    }
  }
}
