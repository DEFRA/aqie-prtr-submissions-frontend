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
import { statusCodes } from '#/server/common/constants/status-codes.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn() }
}))

const BASE = '/operators/facility-report/pollutant-release'
const SELECT_TYPE = `${BASE}/select-type`
const SAVE_URL = '/draft-facility-reports/MOCK-3/pollutant-release'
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
    api.get.mockImplementation(async (path) =>
      path === '/assigned-facilities' ? assignedFacilities : REPORT
    )
    api.post.mockResolvedValue({ reportId: REPORT_ID })
    api.put.mockResolvedValue({})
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

    test('walks the pages, saving each one to the backend, and returns to the report on submit', async () => {
      const chosen = await startWith('air')
      expect(api.put).not.toHaveBeenCalled()

      const pollutantUrl = `${BASE}/air/select-pollutant`
      await get(chosen.headers.location)
      const pollutantPage = await page(pollutantUrl)
      expect(pollutantPage('h1').text()).toContain(
        'Which pollutant was released to air?'
      )
      const pollutant = firstOption(pollutantPage, 'select option[value!=""]')
      const afterPollutant = await post(pollutantUrl, { KvHONC: pollutant })
      expect(afterPollutant.headers.location).toBe(`${BASE}/air/amount`)
      expect(api.put).toHaveBeenLastCalledWith(
        `${SAVE_URL}/air`,
        { page: 'select-pollutant', answers: { KvHONC: pollutant } },
        expect.anything()
      )

      const amountPage = await page(`${BASE}/air/amount`)
      expect(amountPage('h1').text()).toContain(`${pollutant} released to air`)
      expect(amountPage('title').text()).toContain(
        `${pollutant} released to air`
      )
      const no = amountPage('input[name=jANjxX]').last().attr('value')
      const afterAmount = await post(`${BASE}/air/amount`, {
        WReiuv: '200000.7',
        jANjxX: no
      })
      expect(afterAmount.headers.location).toBe(`${BASE}/air/data-source`)
      expect(api.put).toHaveBeenLastCalledWith(
        `${SAVE_URL}/air`,
        {
          page: 'amount',
          answers: { KvHONC: pollutant, WReiuv: 200000.7, jANjxX: 'No' }
        },
        expect.anything()
      )

      const sourcePage = await page(`${BASE}/air/data-source`)
      const measured = firstOption(sourcePage, 'input[name=rhYwvG]')
      const afterSource = await post(`${BASE}/air/data-source`, {
        rhYwvG: measured
      })
      expect(afterSource.headers.location).toBe(
        `${BASE}/air/measurement-method`
      )

      const methodPage = await page(`${BASE}/air/measurement-method`)
      const afterMethod = await post(`${BASE}/air/measurement-method`, {
        XuRWLk: firstOption(methodPage, 'input[name=XuRWLk]')
      })
      expect(afterMethod.headers.location).toBe(`${BASE}/air/check-answers`)
      expect(api.put).toHaveBeenCalledTimes(4)
      expect(api.put.mock.lastCall[1].page).toBe('measurement-method')

      const summary = await get(`${BASE}/air/check-answers`)
      expect(summary.statusCode).toBe(statusCodes.ok)
      expect(cheerio.load(summary.payload)('.govuk-caption-l').text()).toBe(
        'Celsa Swansea Scrap Yard'
      )

      const submitted = await post(`${BASE}/air/check-answers`, {})
      expect(submitted.statusCode).toBe(statusCodes.seeOther)
      expect((await get(submitted.headers.location)).headers.location).toBe(
        '/operators/facility-report'
      )
    })

    test('later pages go back to the previous page, not to the type page', async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      await post(pollutantUrl, {
        KvHONC: firstOption(pollutantPage, 'select option[value!=""]')
      })

      const $ = await page(`${BASE}/air/amount`)

      expect($('.govuk-back-link').attr('href')).toBe(pollutantUrl)
    })

    test('asks how much was accidental when some was, using the earlier answers', async () => {
      await startWith('air')
      const pollutantUrl = `${BASE}/air/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      const pollutant = firstOption(pollutantPage, 'select option[value!=""]')
      await post(pollutantUrl, { KvHONC: pollutant })
      const amountPage = await page(`${BASE}/air/amount`)
      const yes = amountPage('input[name=jANjxX]').first().attr('value')

      const afterAmount = await post(`${BASE}/air/amount`, {
        WReiuv: '10',
        jANjxX: yes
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

    test('does not save a page that is only shown', async () => {
      await startWith('air')
      api.put.mockClear()

      await get(`${BASE}/air/select-pollutant`)

      expect(api.put).not.toHaveBeenCalled()
    })

    test('does not save a page that fails validation', async () => {
      await startWith('air')
      await get(`${BASE}/air/select-pollutant`)
      api.put.mockClear()

      const response = await post(`${BASE}/air/select-pollutant`, {})

      expect(response.statusCode).toBe(statusCodes.ok)
      expect(api.put).not.toHaveBeenCalled()
    })

    test('shows an error rather than carrying on when the backend refuses the save', async () => {
      await startWith('air')
      const pollutantPage = await page(`${BASE}/air/select-pollutant`)
      api.put.mockRejectedValue(new Error('Backend API PUT failed with 409'))

      const response = await post(`${BASE}/air/select-pollutant`, {
        KvHONC: firstOption(pollutantPage, 'select option[value!=""]')
      })

      expect(response.statusCode).toBe(statusCodes.internalServerError)
    })
  })

  describe('a water release', () => {
    test('uses water in the headings and saves to the water form', async () => {
      await startWith('water')
      const pollutantUrl = `${BASE}/water/select-pollutant`
      const pollutantPage = await page(pollutantUrl)
      const pollutant = firstOption(pollutantPage, 'select option[value!=""]')

      expect(pollutantPage('h1').text()).toContain(
        'Which pollutant was released to water?'
      )

      await post(pollutantUrl, { KvHONC: pollutant })
      const amountPage = await page(`${BASE}/water/amount`)

      expect(amountPage('h1').text()).toContain(
        `${pollutant} released to water`
      )
      expect(api.put).toHaveBeenLastCalledWith(
        `${SAVE_URL}/water`,
        { page: 'select-pollutant', answers: { KvHONC: pollutant } },
        expect.anything()
      )
    })
  })

  test('choosing the type again clears the earlier answers', async () => {
    await startWith('air')
    const pollutantUrl = `${BASE}/air/select-pollutant`
    const pollutantPage = await page(pollutantUrl)
    await post(pollutantUrl, {
      KvHONC: firstOption(pollutantPage, 'select option[value!=""]')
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
