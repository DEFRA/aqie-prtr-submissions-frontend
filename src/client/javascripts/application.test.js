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
vi.mock('./back-link.js', () => ({ initBackLinks: vi.fn() }))

describe('client application entry', () => {
  test('initialises cookies, back links and GOV.UK components', async () => {
    const { createAll } = await import('govuk-frontend')
    const { default: cookies } = await import('./cookies.js')
    const { initBackLinks } = await import('./back-link.js')

    await import('./application.js')

    expect(cookies.init).toHaveBeenCalledOnce()
    expect(initBackLinks).toHaveBeenCalledOnce()
    expect(createAll.mock.calls.map(([component]) => component)).toEqual([
      'Button',
      'Checkboxes',
      'ErrorSummary',
      'Radios',
      'SkipLink'
    ])
  })
})
