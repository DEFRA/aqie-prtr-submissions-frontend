import { FACILITIES_PATH } from '#/server/common/constants/operator-paths.js'

// Single source of truth for the PRTR modules; the first URL segment identifies the module.
export const modules = {
  operators: {
    languages: ['en-GB', 'cy'],
    startPath: FACILITIES_PATH
  },
  'national-regulators': {
    languages: ['en-GB'],
    startPath: '/national-regulators/home'
  }
}
