import { describe, test, expect, vi } from 'vitest'

vi.mock('govuk-frontend', () => ({
  createAll: vi.fn(),
  Button: 'Button',
  Checkboxes: 'Checkboxes',
  ErrorSummary: 'ErrorSummary',
  Radios: 'Radios',
  SkipLink: 'SkipLink'
}))
vi.mock('./cookies.js', () => ({ default: { init: vi.fn() } }))
vi.mock('./autocomplete.js', () => ({
  initAutocomplete: vi.fn().mockResolvedValue()
}))

describe('client application entry', () => {
  test('initialises cookies, autocomplete and GOV.UK components', async () => {
    const { createAll } = await import('govuk-frontend')
    const { default: cookies } = await import('./cookies.js')
    const { initAutocomplete } = await import('./autocomplete.js')

    await import('./application.js')

    expect(cookies.init).toHaveBeenCalledOnce()
    expect(initAutocomplete).toHaveBeenCalledOnce()
    expect(createAll.mock.calls.map(([component]) => component)).toEqual([
      'Button',
      'Checkboxes',
      'ErrorSummary',
      'Radios',
      'SkipLink'
    ])
  })
  test('logs a failure to start the autocomplete and carries on', async () => {
    vi.resetModules()
    const failure = new Error('script not found')
    const { initAutocomplete } = await import('./autocomplete.js')
    initAutocomplete.mockRejectedValueOnce(failure)
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    await import('./application.js')

    expect(error).toHaveBeenCalledWith(failure)
    error.mockRestore()
  })
})
