export const content = {
  'en-GB': {
    title: '{name} report for {year}',
    intro:
      'Add one type of data at a time. You will return to this page to add more data or submit your completed report.',
    add: 'Add',
    sections: {
      pollutantReleases: {
        title: 'Pollutant releases',
        empty: 'You have not added any pollutant releases.'
      },
      pollutantTransfers: {
        title: 'Pollutant transfers to wastewater',
        empty: 'You have not added any pollutant transfers.'
      },
      wasteTransfers: {
        title: 'Waste transfers',
        empty: 'You have not added any waste transfers.'
      }
    },
    noDataSummary: 'No data to report',
    noDataText:
      'Contact your regulator if the facility has not released or transferred any listed pollutants or made waste transfers.',
    submit: 'Submit',
    saveAndReturn: 'Save and come back later',
    selectReleaseType: {
      title: 'What type of release was it?',
      options: {
        air: 'Release to air',
        water: 'Release to water',
        land: 'Release to land'
      },
      error: 'Select the type of release',
      continue: 'Continue'
    },
    cannotSubmit: {
      title: 'You cannot submit this report yet',
      body: 'You must add data for at least one of the reporting categories: pollutant releases, pollutant transfers, or waste transfers.',
      returnLink: 'Return to report summary'
    }
  },
  cy: {
    title: '{name} report for {year} --CY',
    intro:
      'Add one type of data at a time. You will return to this page to add more data or submit your completed report. --CY',
    add: 'Add --CY',
    sections: {
      pollutantReleases: {
        title: 'Pollutant releases --CY',
        empty: 'You have not added any pollutant releases. --CY'
      },
      pollutantTransfers: {
        title: 'Pollutant transfers to wastewater --CY',
        empty: 'You have not added any pollutant transfers. --CY'
      },
      wasteTransfers: {
        title: 'Waste transfers --CY',
        empty: 'You have not added any waste transfers. --CY'
      }
    },
    noDataSummary: 'No data to report --CY',
    noDataText:
      'Contact your regulator if the facility has not released or transferred any listed pollutants or made waste transfers. --CY',
    submit: 'Submit --CY',
    saveAndReturn: 'Save and come back later --CY',
    selectReleaseType: {
      title: 'What type of release was it? --CY',
      options: {
        air: 'Release to air --CY',
        water: 'Release to water --CY',
        land: 'Release to land --CY'
      },
      error: 'Select the type of release --CY',
      continue: 'Continue --CY'
    },
    cannotSubmit: {
      title: 'You cannot submit this report yet --CY',
      body: 'You must add data for at least one of the reporting categories: pollutant releases, pollutant transfers, or waste transfers. --CY',
      returnLink: 'Return to report summary --CY'
    }
  }
}
