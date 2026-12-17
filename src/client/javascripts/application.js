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
// Loads in the background: nothing else on the page waits for it, and a
// failure leaves the plain select working.
initAutocomplete().catch((error) => console.error(error))

createAll(Button)
createAll(Checkboxes)
createAll(ErrorSummary)
createAll(Radios)
createAll(SkipLink)
