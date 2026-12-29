// Statuses after the operator has sent the report to their regulator.
const SUBMITTED_STATUSES = new Set([
  'in-review',
  'submitted',
  'zero-return-submitted'
])

// The backend writes statuses with hyphens: accept underscores too.
const normalise = (status) => status?.replaceAll('_', '-')

export const isInProgress = (status) => normalise(status) === 'in-progress'

export const isSubmitted = (status) => SUBMITTED_STATUSES.has(normalise(status))
