// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach } from 'vitest'

const initAllAutocomplete = vi.hoisted(() => vi.fn())

vi.mock('/forms-engine/javascripts/shared.min.js', () => ({
  initAllAutocomplete
}))

const { initAutocomplete } = await import('./autocomplete.js')

describe('initAutocomplete', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('loads the forms engine script when the page has an autocomplete', async () => {
    document.body.innerHTML =
      '<div data-module="govuk-accessible-autocomplete"><select></select></div>'

    await initAutocomplete()

    expect(initAllAutocomplete).toHaveBeenCalledOnce()
  })

  test('does not load the script when the page has no autocomplete', async () => {
    document.body.innerHTML = '<select></select>'

    await initAutocomplete()

    expect(initAllAutocomplete).not.toHaveBeenCalled()
  })
})
