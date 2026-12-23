import {
  describe,
  beforeAll,
  afterAll,
  beforeEach,
  test,
  expect,
  vi
} from 'vitest'
import Boom from '@hapi/boom'
import * as cheerio from 'cheerio'
import { createServer } from '#/server/server.js'
import { api } from '#/server/common/helpers/api-client.js'
import { assignedFacilities } from '#/server/mocks/assigned-facilities.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn(), post: vi.fn() }
}))

const REPORT_ID = '0'.repeat(24)
const EMPTY_REPORT = {
  reportingYear: 2025,
  facilityName: 'Celsa Swansea Scrap Yard',
  isEditable: true,
  pollutantReleases: [],
  pollutantTransfers: [],
  wasteTransfers: []
}

// The backend's answers: the facility list, and the report once it is opened.
function answerWith(report) {
  api.get.mockImplementation(async (path) =>
    path === '/assigned-facilities' ? assignedFacilities : report
  )
  api.post.mockResolvedValue({ reportId: REPORT_ID })
}

describe('Operator facility report page', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    vi.clearAllMocks()
    answerWith(EMPTY_REPORT)
  })

  const get = (url, cookies) =>
    server.inject({ method: 'GET', url, headers: { cookie: cookies.header() } })

  const post = (url, cookies, payload) =>
    server.inject({
      method: 'POST',
      url,
      headers: { cookie: cookies.header() },
      payload
    }) // Opens the facility list, as the browser does, and keeps its cookies and crumb.

  async function openList() {
    const cookies = cookieJar()
    const list = await get('/operators/select-facility', cookies)
    cookies.keep(list)
    const crumb = cheerio.load(list.payload)('input[name="crumb"]').val()
    return { cookies, crumb, list }
  } // Chooses a facility on the list: the form posts its National ID.

  async function chooseFacility(nationalId = 'MOCK-3') {
    const { cookies, crumb } = await openList()
    const chosen = await post('/operators/facility-report', cookies, {
      crumb,
      nationalId
    })
    cookies.keep(chosen)
    const started = await post('/operators/start-report', cookies, {
      crumb,
      nationalId
    })
    cookies.keep(started)
    return { cookies, crumb, chosen, started }
  }

  test('the list posts the chosen facility in a form, with no ID in any link', async () => {
    const { list, crumb } = await openList()
    const $ = cheerio.load(list.payload)
    const form = $('main form').has('[data-testid="facilities-list"]')

    expect(form.attr('method')).toBe('post')
    expect(form.attr('action')).toBe('/operators/facility-report')
    expect(form.find('input[name="crumb"]').val()).toBe(crumb)
    expect(form.find('button[name="nationalId"]').first().val()).toBe('MOCK-1')
    expect($('a[href*="MOCK-"]')).toHaveLength(0)
  })

  test('the start report page identifies the chosen facility', async () => {
    const { cookies, crumb } = await openList()
    const chosen = await post('/operators/facility-report', cookies, {
      crumb,
      nationalId: 'MOCK-3'
    })
    cookies.keep(chosen)

    const page = await get('/operators/start-report', cookies)
    const $ = cheerio.load(page.payload)

    expect(page.statusCode).toBe(200)
    expect($('.govuk-caption-l').text()).toBe('Celsa Swansea Scrap Yard')
    expect($('h1').text()).toBe('Report industrial emissions')
    expect($('main form').attr('action')).toBe('/operators/start-report')
    expect($('main input[name="nationalId"]').val()).toBe('MOCK-3')
    expect($('main a.govuk-link').attr('href')).toBe(
      '/operators/facilities/not-responsible'
    )
  })

  test('choosing a facility shows the start report page, then opens the report', async () => {
    const { cookies, chosen, started } = await chooseFacility()

    expect(chosen.statusCode).toBe(303)
    expect(chosen.headers.location).toBe('/operators/start-report')
    expect(started.statusCode).toBe(303)
    expect(started.headers.location).toBe('/operators/facility-report')

    expect(api.post).toHaveBeenCalledWith(
      '/facility-reports',
      { nationalId: 'MOCK-3' },
      { credential: null }
    )

    const page = await get('/operators/facility-report', cookies)
    const $ = cheerio.load(page.payload)

    expect(page.statusCode).toBe(200)
    expect(api.get).toHaveBeenCalledWith(`/facility-reports/${REPORT_ID}`, {
      credential: null
    })
    expect($('h1').text()).toBe('Celsa Swansea Scrap Yard report for 2025')
    expect($('.govuk-back-link').attr('href')).toBe('/operators/start-report')
    expect($('.govuk-summary-card__title')).toHaveLength(3)
    expect($('main form').attr('action')).toBe(
      '/operators/facility-report/submit'
    )
    expect($('main form .govuk-button').attr('data-prevent-double-click')).toBe(
      'true'
    )
  })

  test('refuses a choice without the CSRF token', async () => {
    const { cookies } = await openList()

    const response = await post('/operators/facility-report', cookies, {
      nationalId: 'MOCK-3'
    })

    expect(response.statusCode).toBe(403)
    expect(api.post).not.toHaveBeenCalled()
  })

  test.each([
    ['no National ID', {}],
    ['an empty National ID', { nationalId: ' ' }],
    ['a National ID over 100 characters', { nationalId: 'E'.repeat(101) }]
  ])('refuses %s', async (_name, fields) => {
    const { cookies, crumb } = await openList()

    const response = await post('/operators/facility-report', cookies, {
      crumb,
      ...fields
    })

    expect(response.statusCode).toBe(400)
    expect(api.post).not.toHaveBeenCalled()
  })

  test.each([
    ['with spaces around it', ' MOCK-3 ', 'MOCK-3'],
    ['of 100 characters', 'E'.repeat(100), 'E'.repeat(100)]
  ])('accepts a National ID %s', async (_name, nationalId, sent) => {
    const { chosen } = await chooseFacility(nationalId)

    expect(chosen.statusCode).toBe(303)
    expect(api.post).toHaveBeenCalledWith(
      '/facility-reports',
      { nationalId: sent },
      { credential: null }
    )
  })

  test.each([
    ['refuses the facility', Boom.forbidden(), 403],
    ['fails', Boom.internal(), 500]
  ])(
    'shows the error page when the backend %s',
    async (_name, error, statusCode) => {
      api.post.mockRejectedValue(error)

      const { started } = await chooseFacility()

      expect(started.statusCode).toBe(statusCode)
    }
  )

  test('goes back to the list when no facility has been chosen', async () => {
    const response = await get('/operators/facility-report', cookieJar())

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('/operators/select-facility')
    expect(api.get).not.toHaveBeenCalled()
  })

  test('goes back to the list when the report has been submitted', async () => {
    const { cookies } = await chooseFacility()
    answerWith({ ...EMPTY_REPORT, isEditable: false })

    const response = await get('/operators/facility-report', cookies)

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('/operators/select-facility')
  })

  describe('Submit', () => {
    test('goes to the cannot submit page, which names the facility, when the report is empty', async () => {
      const { cookies, crumb } = await chooseFacility()

      const submit = await post('/operators/facility-report/submit', cookies, {
        crumb
      })

      expect(submit.statusCode).toBe(303)
      expect(submit.headers.location).toBe(
        '/operators/facility-report/cannot-submit'
      )

      const page = await get(submit.headers.location, cookies)
      const $ = cheerio.load(page.payload)

      expect(page.statusCode).toBe(200)
      expect($('.govuk-caption-xl').text()).toBe('Celsa Swansea Scrap Yard')
      expect($('h1').text()).toBe('You cannot submit this report yet')
      expect($('main a.govuk-link').attr('href')).toBe(
        '/operators/facility-report'
      )
    })

    test('goes back to the report when it has an item', async () => {
      const { cookies, crumb } = await chooseFacility()
      answerWith({ ...EMPTY_REPORT, wasteTransfers: [{}] })

      const submit = await post('/operators/facility-report/submit', cookies, {
        crumb
      })

      expect(submit.statusCode).toBe(303)
      expect(submit.headers.location).toBe('/operators/facility-report')
    })

    test('shows the Welsh text when the language is cy', async () => {
      const { cookies } = await chooseFacility()

      const page = await get(
        '/operators/facility-report/cannot-submit?language=cy',
        cookies
      )

      expect(cheerio.load(page.payload)('h1').text()).toBe(
        'You cannot submit this report yet --CY'
      )
    })

    test('both routes go back to the list when no facility has been chosen', async () => {
      const { cookies, crumb } = await openList()

      const page = await get(
        '/operators/facility-report/cannot-submit',
        cookies
      )
      const submit = await post('/operators/facility-report/submit', cookies, {
        crumb
      })

      expect(page.headers.location).toBe('/operators/select-facility')
      expect(submit.headers.location).toBe('/operators/select-facility')
    })
  })
})

// The cookies the server has set so far, sent back on each request.
function cookieJar() {
  const cookies = new Map()
  return {
    keep(response) {
      for (const cookie of [response.headers['set-cookie'] ?? []].flat()) {
        const [pair] = cookie.split(';')
        const [name] = pair.split('=')
        cookies.set(name, pair)
      }
    },
    header: () => [...cookies.values()].join('; ')
  }
}
