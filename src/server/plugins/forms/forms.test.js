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
const ENTRY_URL = `/facility-reports/${REPORT_ID}/entries/pollutant-release`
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
    return post('/operators/facility-report', { nationalId: 'MOCK-3' })
  }

  async function startWith(releaseType) {
    cookies = {}
    await selectFacility()
    await get('/operators/facility-report')
    await get(SELECT_TYPE)
    return post(SELECT_TYPE, { releaseType })
  }

  const firstOption = ($, selector) => $(selector).first().attr('value')

  const entryCalls = () =>
    api.post.mock.calls.filter(([url]) => url.includes('/entries/'))

  // Answers every air page, up to the check answers page.
  async function walkAir() {
    const url = (name) => `${BASE}/air/${name}`
    await post(url('select-pollutant'), {
      pollutant: firstOption(
        await page(url('select-pollutant')),
        'select option[value!=""]'
      )
    })
    const amount = await page(url('amount'))
    await post(url('amount'), {
      totalAmount: '10',
      hasAccidentalRelease: amount('input[name=hasAccidentalRelease]')
        .last()
        .attr('value')
    })
    const source = await page(url('data-source'))
    await post(url('data-source'), {
      dataSource: firstOption(source, 'input[name=dataSource]')
    })
    const method = await page(url('measurement-method'))
    await post(url('measurement-method'), {
      measurementMethod: firstOption(method, 'input[name=measurementMethod]')
    })
  }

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

    test('walks the pages, saves the entry only when the answers are submitted, and returns to the report', async () => {
      const chosen = await startWith('air')

      const pollutantUrl = `${BASE}/air/select-pollutant`
      await get(chosen.headers.location)
      const pollutantPage = await page(pollutantUrl)
      expect(pollutantPage('h1').text()).toContain(
        'Which pollutant was released to air?'
      )
      const pollutant = firstOption(pollutantPage, 'select option[value!=""]')
      const afterPollutant = await post(pollutantUrl, { pollutant })
      expect(afterPollutant.headers.location).toBe(`${BASE}/air/amount`)

      const amountPage = await page(`${BASE}/air/amount`)
      expect(amountPage('h1').text()).toContain(`${pollutant} released to air`)
      expect(amountPage('title').text()).toContain(
        `${pollutant} released to air`
      )
      const no = amountPage('input[name=hasAccidentalRelease]')
        .last()
        .attr('value')
      const afterAmount = await post(`${BASE}/air/amount`, {
        totalAmount: '200000.7',
        hasAccidentalRelease: no
      })
      expect(afterAmount.headers.location).toBe(`${BASE}/air/data-source`)

      const sourcePage = await page(`${BASE}/air/data-source`)
      const measured = firstOption(sourcePage, 'input[name=dataSource]')
      const afterSource = await post(`${BASE}/air/data-source`, {
        dataSource: measured
      })
      expect(afterSource.headers.location).toBe(
        `${BASE}/air/measurement-method`
      )

      const methodPage = await page(`${BASE}/air/measurement-method`)
      const method = firstOption(methodPage, 'input[name=measurementMethod]')
      const afterMethod = await post(`${BASE}/air/measurement-method`, {
        measurementMethod: method
      })
      expect(afterMethod.headers.location).toBe(`${BASE}/air/check-answers`)
      expect(entryCalls()).toHaveLength(0)

      const summary = await get(`${BASE}/air/check-answers`)
      expect(summary.statusCode).toBe(statusCodes.ok)
      expect(cheerio.load(summary.payload)('.govuk-caption-l').text()).toBe(
        'Celsa Swansea Scrap Yard'
      )

      const submitted = await post(`${BASE}/air/check-answers`, {})
      expect(submitted.statusCode).toBe(statusCodes.seeOther)
      expect(entryCalls()).toEqual([
        [
          ENTRY_URL,
          {
            form: 'air',
            answers: {
              pollutant,
              totalAmount: 200000.7,
              hasAccidentalRelease: 'No',
              dataSource: measured,
              measurementMethod: method
            }
          },
          expect.anything()
        ]
      ])
      expect((await get(submitted.headers.location)).headers.location).toBe(
        '/operators/facility-report'
      )
    })

    test('changing an answer from check answers returns to check answers', async () => {
      await startWith('air')
      await walkAir()
      const summaryUrl = `${BASE}/air/summary`

      const changed = await post(
        `${BASE}/air/amount?returnUrl=${encodeURIComponent(summaryUrl)}`,
        { totalAmount: '99', hasAccidentalRelease: 'No' }
      )
      const back = await get(changed.headers.location)

      expect(changed.headers.location).toBe(summaryUrl)
      expect(back.headers.location).toBe(`${BASE}/air/check-answers`)
      const summary = await page(back.headers.location)
      expect(summary('main').text()).toContain('99')
    })

    test("asks the backend for the pollutants of this report and type once for the person's session", async () => {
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

    test('later pages go back to the previous page, not to the type page', async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      await post(pollutantUrl, {
        pollutant: firstOption(pollutantPage, 'select option[value!=""]')
      })

      const $ = await page(`${BASE}/air/amount`)

      expect($('.govuk-back-link').attr('href')).toBe(pollutantUrl)
    })

    test('asks how much was accidental when some was, using the earlier answers', async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      const pollutant = firstOption(pollutantPage, 'select option[value!=""]')
      await post(pollutantUrl, { pollutant })
      const amountPage = await page(`${BASE}/air/amount`)
      const yes = amountPage('input[name=hasAccidentalRelease]')
        .first()
        .attr('value')

      const afterAmount = await post(`${BASE}/air/amount`, {
        totalAmount: '10',
        hasAccidentalRelease: yes
      })
      const accidental = await page(afterAmount.headers.location)

      expect(afterAmount.headers.location).toBe(`${BASE}/air/accidental-amount`)
      expect(accidental('h1').text()).toContain(
        'How much of the total was released accidentally?'
      )
      expect(accidental('.govuk-hint').text()).toContain(
        `You entered a total amount of 10kg of ${pollutant.charAt(0).toLowerCase()}${pollutant.slice(1)} released to air`
      )
    })

    test('shows an error rather than carrying on when the backend refuses the entry', async () => {
      await startWith('air')
      await walkAir()
      api.post.mockRejectedValue(new Error('Backend API POST failed with 400'))

      const response = await post(`${BASE}/air/check-answers`, {})

      expect(response.statusCode).toBe(statusCodes.internalServerError)
    })
  })

  describe('a water release', () => {
    test('uses water in the headings', async () => {
      await startWith('water')
      const pollutantUrl = `${BASE}/water/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      const pollutant = firstOption(pollutantPage, 'select option[value!=""]')

      expect(pollutantPage('h1').text()).toContain(
        'Which pollutant was released to water?'
      )

      await post(pollutantUrl, { pollutant })
      const amountPage = await page(`${BASE}/water/amount`)

      expect(amountPage('h1').text()).toContain(
        `${pollutant} released to water`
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
