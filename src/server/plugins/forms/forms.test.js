import {
  describe,
  beforeAll,
  afterAll,
  beforeEach,
  test,
  expect,
  vi
} from 'vitest'
import * as cheerio from 'cheerio'
import { createServer } from '#/server/server.js'
import { api } from '#/server/common/helpers/api-client.js'
import { assignedFacilities } from '#/server/mocks/assigned-facilities.js'
import { pollutants } from './fixtures/pollutants.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn(), post: vi.fn() }
}))

const BASE = '/operators/facility-report/pollutant-release'
const SELECT_TYPE = `${BASE}/select-type`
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
    server = await createServer()
    await server.initialize()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockImplementation(async (path) => {
      if (path === '/assigned-facilities') return assignedFacilities
      return path.startsWith('/pollutants') ? pollutants : REPORT
    })
    api.post.mockResolvedValue({ reportId: REPORT_ID })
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

  const get = (url) => send('GET', url)
  const post = (url, fields) =>
    send('POST', url, { crumb: cookies.crumb, ...fields })
  const page = async (url) => cheerio.load((await get(url)).payload)

  // Chooses a facility on the list, as the browser does: its form posts the National ID.
  async function selectFacility() {
    await get('/operators/select-facility')
    await post('/operators/facility-report', { nationalId: 'MOCK-3' })
    return post('/operators/start-report', { nationalId: 'MOCK-3' })
  }

  async function startWith(releaseType) {
    cookies = {}
    await selectFacility()
    await get('/operators/facility-report')
    await get(SELECT_TYPE)
    return post(SELECT_TYPE, { releaseType })
  }

  const firstOption = ($, selector) => $(selector).first().attr('value')

  describe('choosing the type of release', () => {
    test('goes back to the facilities list when no facility is chosen', async () => {
      cookies = {}
      const shown = await get(SELECT_TYPE)
      await get('/operators/facilities')
      const posted = await post(SELECT_TYPE, { releaseType: 'air' })

      expect(shown.headers.location).toBe('/operators/select-facility')
      expect(posted.headers.location).toBe('/operators/select-facility')
    })

    test('the Add link on the report page goes to it', async () => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      const $ = await page('/operators/facility-report')

      expect($('.govuk-summary-card__actions a').first().attr('href')).toBe(
        SELECT_TYPE
      )
    })

    test('asks for air, water or land and names the facility', async () => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      const $ = await page(SELECT_TYPE)

      expect($('.govuk-caption-l').text()).toBe('Celsa Swansea Scrap Yard')
      expect($('h1').text().trim()).toBe('What type of release was it?')
      expect(
        $('input[name=releaseType]')
          .map((_i, input) => $(input).attr('value'))
          .get()
      ).toEqual(['air', 'water', 'land'])
      expect($('.govuk-back-link').attr('href')).toBe(
        '/operators/facility-report'
      )
    })

    test('shows the Welsh text when the language is cy', async () => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      const $ = await page(`${SELECT_TYPE}?language=cy`)

      expect($('h1').text().trim()).toBe('What type of release was it? --CY')
      expect($('main .govuk-button-group a').text().trim()).toBe('Cancel --CY')
    })

    test('has a cancel link next to Continue that goes back to the facility report', async () => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      const $ = await page(SELECT_TYPE)

      expect($('main .govuk-button-group a').text().trim()).toBe('Cancel')
      expect($('main .govuk-button-group a').attr('href')).toBe(
        '/operators/facility-report'
      )
    })

    test.each([
      ['nothing is chosen', {}],
      ['an unknown type is sent', { releaseType: 'sea' }]
    ])('shows an error when %s', async (_name, fields) => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      await get(SELECT_TYPE)
      const response = await post(SELECT_TYPE, fields)
      const $ = cheerio.load(response.payload)

      expect(response.statusCode).toBe(statusCodes.badRequest)
      expect($('.govuk-error-summary').text()).toContain(
        'Select the type of release'
      )
      expect($('title').text()).toContain(
        'Error: What type of release was it? |'
      )
    })

    test('has no Error prefix in the title when there is no error', async () => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      const $ = await page(SELECT_TYPE)

      expect($('title').text()).not.toContain('Error:')
    })

    test('has the Welsh Error prefix in the title when the language is cy', async () => {
      cookies = {}
      await selectFacility()
      await get('/operators/facility-report')
      await get(SELECT_TYPE)
      const response = await post(`${SELECT_TYPE}?language=cy`, {})
      const $ = cheerio.load(response.payload)

      expect($('title').text()).toContain('Error: --CY')
    })

    test.each(['air', 'water', 'land'])(
      'choosing %s goes to that form, which starts at the pollutant page',
      async (releaseType) => {
        const chosen = await startWith(releaseType)
        const start = await get(chosen.headers.location)

        expect(chosen.headers.location).toBe(`${BASE}/${releaseType}`)
        expect(start.headers.location).toBe(
          `${BASE}/${releaseType}/select-pollutant`
        )
      }
    )
  })

  describe('an air release', () => {
    test('the pollutant page names the facility and has a cancel link to the facility report', async () => {
      await startWith('air')

      const $ = await page(`${BASE}/air/select-pollutant`)

      expect($('.govuk-caption-l').text()).toBe('Celsa Swansea Scrap Yard')
      expect($('.govuk-back-link').attr('href')).toBe(SELECT_TYPE)
      expect($('main .govuk-button-group a').text().trim()).toBe('Cancel')
      expect($('main .govuk-button-group a').attr('href')).toBe(
        '/operators/facility-report'
      )
    })

    test('offers the pollutants by ID and accepts the chosen ID as the answer', async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      const $ = await page(pollutantUrl)
      const ids = $('select option[value!=""]')
        .map((_i, option) => $(option).attr('value'))
        .get()

      expect(ids).toEqual(
        pollutants.pollutants.map(({ pollutantId }) => String(pollutantId))
      )
      const posted = await post(pollutantUrl, { pollutant: ids[0] })
      expect(posted.statusCode).toBe(statusCodes.seeOther)
      expect(posted.headers.location).not.toContain('select-pollutant')
    })

    test('puts Error in the title of a form page that shows errors', async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      await page(pollutantUrl)
      const posted = await post(pollutantUrl, {})
      const shown =
        posted.statusCode === statusCodes.ok
          ? posted
          : await get(posted.headers.location)
      const $ = cheerio.load(shown.payload)

      expect($('.govuk-error-summary')).toHaveLength(1)
      expect($('title').text()).toContain('Error: ')
    })

    test("asks the backend for the pollutants of this report and type once for the report's session", async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      await post(pollutantUrl, {
        pollutant: firstOption(pollutantPage, 'select option[value!=""]')
      })
      await page(`${BASE}/air/amount`)

      const asked = api.get.mock.calls.filter(([url]) =>
        url.startsWith('/pollutants')
      )
      expect(asked).toEqual([
        [
          `/pollutants?reportId=${REPORT_ID}&section=pollutant-releases&mediumCode=AIR`,
          expect.anything()
        ]
      ])
    })
  })

  describe('a water release', () => {
    test('uses water in the headings', async () => {
      await startWith('water')
      const pollutantUrl = `${BASE}/water/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      expect(pollutantPage('h1').text()).toContain(
        'Which pollutant was released to water?'
      )
    })
  })

  test('choosing the type again clears the earlier answers', async () => {
    await startWith('air')
    const pollutantUrl = `${BASE}/air/select-pollutant`
    const pollutantPage = await page(pollutantUrl)
    await post(pollutantUrl, {
      pollutant: firstOption(pollutantPage, 'select option[value!=""]')
    })

    await post(SELECT_TYPE, { releaseType: 'air' })
    const again = await page(pollutantUrl)

    expect(again('select option[selected]')).toHaveLength(0)
  })

  test('sends a form page to the facilities list when no facility is chosen', async () => {
    cookies = {}

    const response = await get(`${BASE}/air/select-pollutant`)

    expect(response.headers.location).toBe('/operators/select-facility')
  })

  test('responds with not found for a form that does not exist', async () => {
    await startWith('air')

    const response = await get(`${BASE}/no-such-form`)

    expect(response.statusCode).toBe(statusCodes.notFound)
  })

  test('shows Welsh content as English plus --CY', async () => {
    await startWith('air')

    const $ = await page(`${BASE}/air/select-pollutant?language=cy`)

    expect($('h1').text()).toContain(
      'Which pollutant was released to air? --CY'
    )
  })
})
