import { REPORT_PATH } from '#/server/common/constants/operator-paths.js'

// A journey is a group of forms that share one set of files (its folder under
// routes/operators/facility-report/forms) and one URL prefix. Each form fills
// the [[name]] placeholders in those files with its variables, so adding a
// type means adding a line here. The forms are reached at
// /operators/facility-report/<journey>/<form>/<page>.
export const journeys = [
  {
    name: 'pollutant-release',
    // The backend's name for the report section whose pollutants the journey
    // offers, and for each form the medium it asks for.
    pollutantSection: 'pollutant-releases',
    forms: [
      {
        id: '3c1b5e0e-6a53-4f0a-9d6c-4f2a7a1b8c01',
        slug: 'air',
        title: 'Add a pollutant release to air',
        mediumCode: 'AIR',
        variables: { releaseType: 'air' }
      },
      {
        id: '3c1b5e0e-6a53-4f0a-9d6c-4f2a7a1b8c02',
        slug: 'water',
        title: 'Add a pollutant release to water',
        mediumCode: 'WATER',
        variables: { releaseType: 'water' }
      },
      {
        id: '3c1b5e0e-6a53-4f0a-9d6c-4f2a7a1b8c03',
        slug: 'land',
        title: 'Add a pollutant release to land',
        mediumCode: 'LAND',
        variables: { releaseType: 'land' }
      }
    ]
  }
]

export const journeyPath = ({ name }) => `${REPORT_PATH}/${name}`

export const findJourney = (name) => journeys.find((j) => j.name === name)

export const findJourneyOfPath = (path) =>
  journeys.find((journey) => path.startsWith(`${journeyPath(journey)}/`))
