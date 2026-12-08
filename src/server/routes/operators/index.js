import { modules } from '#/config/modules.js'
import { facilitiesController } from './facilities/controller.js'
import { facilityReportController } from './facility-report/controller.js'
import {
  selectReleaseTypeController,
  submitReleaseTypeController
} from './facility-report/select-release-type.js'
import {
  cannotSubmitController,
  submitReportController
} from './facility-report/submit-controller.js'
import { missingFacilityController } from './missing-facility/controller.js'
import { notResponsibleController } from './not-responsible/controller.js'

const prefix = 'operators'

export const operators = {
  plugin: {
    name: prefix,
    register(server) {
      server.route([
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
      ])
    }
  }
}
