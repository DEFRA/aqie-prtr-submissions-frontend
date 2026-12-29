const AUTOCOMPLETE_SELECTOR = '[data-module="govuk-accessible-autocomplete"]'

// Served by the app from the forms engine package (see serve-static-files.js)
const FORMS_ENGINE_SCRIPT = '/forms-engine/javascripts/shared.min.js'

// The forms engine renders autocomplete fields as a plain select. Its own
// script turns them into autocompletes, so it is loaded only on pages that
// have one.
export async function initAutocomplete() {
  if (!document.querySelector(AUTOCOMPLETE_SELECTOR)) {
    return
  }

  const { initAllAutocomplete } = await import(
    /* @vite-ignore */ FORMS_ENGINE_SCRIPT
  )
  initAllAutocomplete()
}
