import { describe, beforeAll, afterAll, test, expect, vi } from 'vitest'
import * as cheerio from 'cheerio'
import { createServer } from '#/server/server.js'
import { api } from '#/server/common/helpers/api-client.js'
import { assignedFacilities } from '#/server/mocks/assigned-facilities.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn() }
}))

describe('Operator facility report page', () => {
  let server

  beforeAll(async () => {
    api.get.mockResolvedValue(assignedFacilities)
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  const get = (url, cookie) =>
    server.inject({ method: 'GET', url, headers: cookie ? { cookie } : {} })

  const cookieFrom = (response) =>
    [response.headers['set-cookie']]
      .flat()
      .filter(Boolean)
      .map((c) => c.split(';')[0])
      .join('; ')

  test('selecting a facility redirects to the clean URL and renders its report', async () => {
    const select = await get('/operators/facility-report?facilityId=MOCK-3')

    expect(select.statusCode).toBe(302)
    expect(select.headers.location).toBe('/operators/facility-report')

    const response = await get('/operators/facility-report', cookieFrom(select))
    const $ = cheerio.load(response.payload)

    expect(response.statusCode).toBe(200)
    expect($('h1').text()).toBe('Celsa Swansea Scrap Yard report for 2026')
    expect($('.govuk-back-link').attr('href')).toBe(
      '/operators/select-facility'
    )
    expect($('.govuk-summary-card__title')).toHaveLength(3)
    expect($('.govuk-summary-card__actions a')).toHaveLength(3)
    expect($('.govuk-details__summary-text').text().trim()).toBe(
      'No data to report'
    )
    expect($('main .govuk-button').text().trim()).toBe('Submit')
  })

  test('returns 404 when the selected facility does not exist', async () => {
    const response = await get('/operators/facility-report?facilityId=unknown')

    expect(response.statusCode).toBe(404)
  })

  test('redirects to the facilities list when no facility has been selected', async () => {
    const response = await get('/operators/facility-report')

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('/operators/select-facility')
  })

  test('the facilities list links to the report page for the facility', async () => {
    const response = await get('/operators/select-facility')
    const $ = cheerio.load(response.payload)

    expect($('[data-testid="facilities-list"] a').first().attr('href')).toBe(
      '/operators/facility-report?facilityId=MOCK-1'
    )
  })
})
