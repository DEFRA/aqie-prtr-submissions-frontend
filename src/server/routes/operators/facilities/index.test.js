import { describe, beforeAll, afterAll, test, expect, vi } from 'vitest'
import * as cheerio from 'cheerio'
import { createServer } from '#/server/server.js'
import { config } from '#/config/config.js'
import { getAssignedFacilities } from './service.js'
import { assignedFacilities } from '#/server/mocks/assigned-facilities.js'

vi.mock('./service.js', () => ({
  getAssignedFacilities: vi.fn()
}))

describe('Operator facilities page', () => {
  let server

  beforeAll(async () => {
    getAssignedFacilities.mockResolvedValue(assignedFacilities)
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('GET /operators/select-facility renders the landing page', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/operators/select-facility'
    })
    const $ = cheerio.load(response.payload)

    expect(response.statusCode).toBe(200)
    expect(response.request.response.source.template).toBe(
      'operators/facilities/index'
    )
    expect($('h1').text()).toBe('Facilities you are responsible for')
    expect($('title').text()).toContain('Facilities you are responsible for')
    expect($('title').text()).toContain(config.get('serviceName'))
  })

  test('GET /operators/select-facility lists the facilities with their status', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/operators/select-facility'
    })
    const $ = cheerio.load(response.payload)
    const items = $('[data-testid="facilities-list"] li')

    expect(items).toHaveLength(3)
    expect(items.first().hasClass('govuk-!-padding-top-4')).toBe(true)
    expect(items.first().text()).toContain(
      'Celsa Manufacturing (UK) Limited, Tremorfa Melt Shop'
    )
    const openButton = items.first().find('button')
    expect(openButton.attr('name')).toBe('nationalId')
    expect(openButton.attr('value')).toBe('MOCK-1')
    expect(openButton.attr('aria-describedby')).toBe('facility-1-status')
    expect(items.first().find('.govuk-tag--yellow').text().trim()).toBe(
      'Report in progress'
    )
    expect(items.eq(1).find('button')).toHaveLength(0)
    expect(items.eq(1).find('.govuk-tag--blue').text().trim()).toBe(
      'Report submitted'
    )
    expect(items.eq(2).find('.govuk-tag')).toHaveLength(0)
    expect(items.eq(2).text()).toContain('Not started')
  })

  test('GET /operators/select-facility shows the two help links in order', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/operators/select-facility'
    })
    const $ = cheerio.load(response.payload)
    const links = $('main p.govuk-body > a.govuk-link')
      .map((_i, el) => $(el).text())
      .get()

    expect($('main h2').text()).toBe('Is this list correct?')
    expect($('main h2').nextAll('p').find('a')).toHaveLength(2)
    expect(links).toEqual([
      'Tell us about a missing facility',
      'Tell us about a facility you are not responsible for'
    ])
  })
})
