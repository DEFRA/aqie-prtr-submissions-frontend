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

describe('client application entry', () => {
  test('initialises cookies and GOV.UK components', async () => {
    const { createAll } = await import('govuk-frontend')
    const { default: cookies } = await import('./cookies.js')

    await import('./application.js')

    expect(cookies.init).toHaveBeenCalledOnce()
    expect(createAll.mock.calls.map(([component]) => component)).toEqual([
      'Button',
      'Checkboxes',
      'ErrorSummary',
      'Radios',
      'SkipLink'
    ])
  })
})
