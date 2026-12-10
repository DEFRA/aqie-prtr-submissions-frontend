import { describe, beforeAll, afterAll, test, expect, vi } from 'vitest'
import * as cheerio from 'cheerio'
import { createServer } from '#/server/server.js'
import { api } from '#/server/common/helpers/api-client.js'
import { assignedFacilities } from '#/server/mocks/assigned-facilities.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn(), post: vi.fn() }
}))

const BASE = '/operators/facility-report/pollutant-release'
const REPORT_ID = '0'.repeat(24)
const REPORT = {
  reportingYear: 2025,
  facilityName: 'Celsa Swansea Scrap Yard',
  isEditable: true,
  pollutantReleases: [],
  pollutantTransfers: [],
  wasteTransfers: []
}

describe('pollutant release form journey', () => {
  let server
  let cookies = {}

  beforeAll(async () => {
    api.get.mockImplementation(async (path) =>
      path === '/assigned-facilities' ? assignedFacilities : REPORT
    )
    api.post.mockResolvedValue({ reportId: REPORT_ID })
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  const cookieHeader = () =>
    Object.entries(cookies)
      .map(([name, value]) => `${name}=${value}`)
      .join('; ')

  async function send(method, url, payload) {
    const response = await server.inject({
      method,
      url,
      payload,
      headers: { cookie: cookieHeader() }
    })
    for (const header of [response.headers['set-cookie']].flat()) {
      if (header) {
        const [pair] = header.split(';')
        const [name, ...value] = pair.split('=')
        cookies[name] = value.join('=')
      }
    }
    return response
  }

  const post = (url, fields) =>
    send('POST', url, { crumb: cookies.crumb, ...fields })

  // Chooses a facility on the list, as the browser does: its form posts the National ID.
  async function selectFacility() {
    await send('GET', '/operators/select-facility')
    return post('/operators/facility-report', { nationalId: 'MOCK-3' })
  }

  test('goes back to the facilities list when no facility is chosen', async () => {
    cookies = {}
    const response = await send('GET', `${BASE}/new`)

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('/operators/select-facility')
  })

  test('the Add link on the report page starts the form', async () => {
    cookies = {}
    await selectFacility()
    const report = await send('GET', '/operators/facility-report')
    const $ = cheerio.load(report.payload)

    expect($('.govuk-summary-card__actions a').first().attr('href')).toBe(
      `${BASE}/new`
    )
  })

  test('walks the pages and returns to the report page on submit', async () => {
    cookies = {}
    await selectFacility()

    const start = await send('GET', `${BASE}/new`)
    expect(start.headers.location).toBe(BASE)

    const first = await send('GET', BASE)
    expect(first.headers.location).toBe(`${BASE}/select-type`)

    const type = await send('GET', first.headers.location)
    expect(type.statusCode).toBe(200)
    expect(cheerio.load(type.payload)('h1').text()).toContain(
      'What type of release was it?'
    )

    const radio = cheerio.load(type.payload)('input[type=radio]').first()
    const afterType = await post(first.headers.location, {
      oRoqFv: radio.attr('value')
    })
    expect(afterType.headers.location).toBe(
      `${BASE}/which-pollutant-was-released-to-air`
    )

    const pollutantPage = cheerio.load(
      (await send('GET', afterType.headers.location)).payload
    )
    expect(pollutantPage('h1').text()).toContain(
      'Which pollutant was released to air?'
    )
    const pollutant = pollutantPage('select option[value!=""]')
      .first()
      .attr('value')
    const afterPollutant = await post(afterType.headers.location, {
      KvHONC: pollutant
    })
    expect(afterPollutant.headers.location).toBe(
      `${BASE}/carbon-dioxide-co2-released-to-air`
    )

    const amountPage = cheerio.load(
      (await send('GET', afterPollutant.headers.location)).payload
    )
    expect(amountPage('h1').text()).toContain(`${pollutant} released to air`)
    expect(amountPage('title').text()).toContain(`${pollutant} released to air`)
    const no = amountPage('input[name=jANjxX]').last().attr('value')
    const afterAmount = await post(afterPollutant.headers.location, {
      WReiuv: '200000.7',
      jANjxX: no
    })
    expect(afterAmount.headers.location).toBe(`${BASE}/summary`)

    const summary = await send('GET', `${BASE}/summary`)
    expect(summary.statusCode).toBe(200)

    const submitted = await post(`${BASE}/summary`, {})
    expect(submitted.statusCode).toBe(303)

    const status = await send('GET', submitted.headers.location)
    expect(status.headers.location).toBe('/operators/facility-report')
  })

  test('uses the chosen release type in the next page headings', async () => {
    cookies = {}
    await selectFacility()
    await send('GET', `${BASE}/new`)

    const afterType = await post(`${BASE}/select-type`, {
      oRoqFv: 'Release to water'
    })
    const pollutantPage = cheerio.load(
      (await send('GET', afterType.headers.location)).payload
    )

    expect(pollutantPage('h1').text()).toContain(
      'Which pollutant was released to water?'
    )
  })

  test('responds with not found for a form that does not exist', async () => {
    const response = await send(
      'GET',
      '/operators/facility-report/no-such-form'
    )

    expect(response.statusCode).toBe(404)
  })

  test('starting again clears earlier answers', async () => {
    await send('GET', `${BASE}/new`)
    const page = await send('GET', `${BASE}/select-type`)

    expect(
      cheerio.load(page.payload)('input[type=radio]:checked')
    ).toHaveLength(0)
  })

  test('shows Welsh content as English plus --CY', async () => {
    const response = await send('GET', `${BASE}/select-type?language=cy`)

    expect(cheerio.load(response.payload)('h1').text()).toContain('--CY')
  })
})
