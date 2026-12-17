import {
  createAll,
  Button,
  Checkboxes,
  ErrorSummary,
  Radios,
  SkipLink
} from 'govuk-frontend'
import cookies from './cookies.js'
import { initAutocomplete } from './autocomplete.js'

cookies.init()

createAll(Button)
createAll(Checkboxes)
createAll(ErrorSummary)
createAll(Radios)
createAll(SkipLink)

// Last, so the GOV.UK components above don't wait for the autocomplete script.
// A failure to load it leaves the plain select working.
try {
  await initAutocomplete()
} catch (error) {
  console.error(error)
}
