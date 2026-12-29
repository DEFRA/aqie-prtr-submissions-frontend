import { describe, test, expect, vi, afterEach } from 'vitest'
import { config } from '#/config/config.js'
import { api, callApi } from './api-client.js'

function stubFetch(response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('calls the backend with the credential', async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({ reportingYear: 2025, facilities: [] })
    })

    const result = await api.get('/assigned-facilities', { credential: 'abc' })

    expect(result).toEqual({ reportingYear: 2025, facilities: [] })
    expect(fetchMock).toHaveBeenCalledWith(
      `${config.get('backendApi.baseUrl')}/assigned-facilities`,
      expect.objectContaining({
        method: 'GET',
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer abc'
        }
      })
    )
  })

  test('sends no Authorization header without a credential', async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({})
    })

    await api.get('/assigned-facilities')

    const [, options] = fetchMock.mock.calls[0]
    expect(options.headers.authorization).toBeUndefined()
  })

  test.each([
    [401, 401],
    [404, 404],
    [409, 409],
    [503, 500]
  ])('turns a backend %s into a %s', async (backendStatus, statusCode) => {
    stubFetch({ ok: false, status: backendStatus })

    await expect(callApi('/assigned-facilities')).rejects.toMatchObject({
      output: { statusCode }
    })
  })

  test('returns null for a 204 response', async () => {
    stubFetch({ ok: true, status: 204 })

    await expect(api.get('/assigned-facilities')).resolves.toBeNull()
  })

  test('sends a JSON body and custom headers on POST', async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({})
    })

    await api.post('/facilities', { name: 'Site' }, { headers: { 'x-a': '1' } })

    expect(fetchMock).toHaveBeenCalledWith(
      `${config.get('backendApi.baseUrl')}/facilities`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Site' }),
        headers: { 'content-type': 'application/json', 'x-a': '1' }
      })
    )
  })

  test('sends a JSON body and the credential on PUT', async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({})
    })

    await api.put('/drafts', { page: 'amount' }, { credential: 'abc' })

    const [, options] = fetchMock.mock.calls[0]
    expect(options.method).toBe('PUT')
    expect(options.body).toBe(JSON.stringify({ page: 'amount' }))
    expect(options.headers.authorization).toBe('Bearer abc')
  })
})
