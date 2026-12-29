// Dummy backend responses keyed by 'METHOD path'; remove entries as real endpoints are agreed.
// Each one must have the same shape as the real endpoint (PRTR_SUBMISSIONS_API_DESIGN.md).
export const assignedFacilities = {
  reportingYear: 2025,
  facilities: [
    {
      reportId: '665f1c2a9b1e8a0012345678',
      nationalId: 'MOCK-1',
      facilityName: 'Celsa Manufacturing (UK) Limited, Tremorfa Melt Shop',
      status: 'in-progress',
      address: {
        streetName: 'Tremorfa Industrial Estate',
        cityName: 'Cardiff',
        postcode: 'CF24 2QW'
      }
    },
    {
      reportId: '665f1c2a9b1e8a0012345679',
      nationalId: 'MOCK-2',
      facilityName: 'Celsa Cardiff Scrap Yard',
      status: 'submitted',
      address: {
        streetName: 'Mary Avenue',
        cityName: 'Birtley',
        postcode: 'DH3 1JF'
      }
    },
    {
      reportId: null,
      nationalId: 'MOCK-3',
      facilityName: 'Celsa Swansea Scrap Yard',
      status: 'not-started',
      address: {
        streetName: 'Graigola Wharf, King’s Dock',
        cityName: 'Swansea',
        postcode: 'SA1 8QT'
      }
    }
  ]
}
