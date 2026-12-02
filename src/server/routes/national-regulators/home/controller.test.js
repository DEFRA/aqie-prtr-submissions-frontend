import { describe, test, expect, vi } from 'vitest'
import { homeController } from './controller.js'

const h = { view: vi.fn((template, context) => ({ template, context })) }

describe('national regulators home controller', () => {
  test.each([[{}], [{ app: { language: 'cy' } }]])(
    'renders the home view with English text for request %j',
    (request) => {
      const { template, context } = homeController.handler(request, h)

      expect(template).toBe('national-regulators/home/index')
      expect(context).toEqual({
        pageTitle: 'Home',
        caption: 'National Regulator data collection'
      })
    }
  )
})
