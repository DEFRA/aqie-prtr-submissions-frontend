import { describe, test, expect, vi } from 'vitest'
import { notResponsibleController } from './controller.js'

const h = { view: vi.fn((template, context) => ({ template, context })) }

describe('not responsible controller', () => {
  test('renders the static page with English text by default', () => {
    const { template, context } = notResponsibleController.handler({}, h)

    expect(template).toBe('operators/not-responsible/index')
    expect(context).toEqual({
      pageTitle:
        'Contact your regulator about facilities you are not responsible for',
      backLink: { href: '/operators/select-facility' },
      intro:
        'Tell your regulator you are not responsible for reporting data for the facilities you selected.',
      knowResponsible:
        'If you know who is responsible for these facilities, give your regulator their details.',
      nextHeading: 'What happens next',
      nextRegulator:
        'Your regulator will tell Defra who is responsible for reporting data for the facilities.',
      nextDefra:
        'Defra will then remove the facilities from your list and email you to confirm this has been done.',
      returnLink: 'Return to facilities',
      facilitiesPath: '/operators/select-facility'
    })
  })

  test('renders the Welsh text when the request language is cy', () => {
    const { context } = notResponsibleController.handler(
      { app: { language: 'cy' } },
      h
    )

    expect(context.pageTitle).toBe(
      'Contact your regulator about facilities you are not responsible for --CY'
    )
    expect(context.nextHeading).toBe('What happens next --CY')
  })
})
