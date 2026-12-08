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

  describe('submitting without any data', () => {
    const selectFacility = async () => {
      const select = await get('/operators/facility-report?facilityId=MOCK-3')
      const report = await get('/operators/facility-report', cookieFrom(select))
      const cookie = [cookieFrom(select), cookieFrom(report)]
        .filter(Boolean)
        .join('; ')
      const crumb = cookie.match(/crumb=([^;]+)/)?.[1]
      return { cookie, crumb, report }
    }

    test('the Submit button posts to the submit route with the CSRF token', async () => {
      const { report, crumb } = await selectFacility()
      const $ = cheerio.load(report.payload)

      expect($('main form').attr('action')).toBe(
        '/operators/facility-report/submit'
      )
      expect($('main form input[name=crumb]').attr('value')).toBe(crumb)
    })

    test('goes to the cannot submit page, which names the facility', async () => {
      const { cookie, crumb } = await selectFacility()
      const submit = await server.inject({
        method: 'POST',
        url: '/operators/facility-report/submit',
        payload: { crumb },
        headers: { cookie }
      })

      expect(submit.statusCode).toBe(303)
      expect(submit.headers.location).toBe(
        '/operators/facility-report/cannot-submit'
      )

      const page = await get(submit.headers.location, cookie)
      const $ = cheerio.load(page.payload)

      expect(page.statusCode).toBe(200)
      expect($('.govuk-caption-xl').text()).toBe('Celsa Swansea Scrap Yard')
      expect($('h1').text()).toBe('You cannot submit this report yet')
      expect($('main .govuk-body').first().text()).toContain(
        'You must add data for at least one of the reporting categories'
      )
      expect($('main a.govuk-link').attr('href')).toBe(
        '/operators/facility-report'
      )
    })

    test('shows the Welsh text when the language is cy', async () => {
      const { cookie } = await selectFacility()
      const page = await get(
        '/operators/facility-report/cannot-submit?language=cy',
        cookie
      )

      expect(cheerio.load(page.payload)('h1').text()).toBe(
        'You cannot submit this report yet --CY'
      )
    })

    test('both routes go back to the facilities list when no facility is selected', async () => {
      const page = await get('/operators/facility-report/cannot-submit')
      const home = await get('/operators/select-facility')
      const crumb = cookieFrom(home).match(/crumb=([^;]+)/)?.[1]
      const submit = await server.inject({
        method: 'POST',
        url: '/operators/facility-report/submit',
        payload: { crumb },
        headers: { cookie: cookieFrom(home) }
      })

      expect(page.headers.location).toBe('/operators/select-facility')
      expect(submit.headers.location).toBe('/operators/select-facility')
    })
  })
})
