import { describe, test, expect, vi, beforeEach } from 'vitest'
import { config } from '#/config/config.js'
import {
  createFormsService,
  formSubmissionService,
  outputService
} from './services.js'
import { loadFormDefinition } from './load-form.js'
import { fetchPollutantItems, toListItems } from './pollutant-lists.js'

vi.mock('./load-form.js', () => ({ loadFormDefinition: vi.fn() }))
vi.mock('./pollutant-lists.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchPollutantItems: vi.fn()
}))

const journey = {
  name: 'pollutant-release',
  forms: [
    {
      id: 'id-air',
      slug: 'air',
      title: 'Air',
      variables: { releaseType: 'air' }
    }
  ]
}

describe('createFormsService', () => {
  beforeEach(() => {
    loadFormDefinition.mockResolvedValue({ name: 'definition' })
  })

  test('finds a form by slug or id, without its variables, and answers not found for others', async () => {
    const service = createFormsService(journey)

    const bySlug = await service.getFormMetadata('air')
    const byId = await service.getFormMetadataById('id-air')

    expect(bySlug).toMatchObject({ id: 'id-air', slug: 'air', title: 'Air' })
    expect(bySlug).not.toHaveProperty('variables')
    expect(byId).toEqual(bySlug)
    await expect(service.getFormMetadata('sea')).rejects.toMatchObject({
      output: { statusCode: 404 }
    })
    await expect(service.getFormMetadataById('nope')).rejects.toMatchObject({
      output: { statusCode: 404 }
    })
  })

  test("loads a form's definition once, with its variables, when first asked for", async () => {
    const service = createFormsService(journey)

    const first = await service.getFormDefinition('id-air')
    await service.getFormDefinition('id-air')

    expect(first).toEqual({ name: 'definition' })
    expect(loadFormDefinition).toHaveBeenCalledTimes(1)
    expect(loadFormDefinition).toHaveBeenCalledWith(
      expect.stringMatching(/forms\/pollutant-release$/),
      expect.objectContaining({ variables: { releaseType: 'air' } })
    )
  })

  test('tries again after a failed load', async () => {
    loadFormDefinition.mockRejectedValueOnce(new Error('backend down'))
    const service = createFormsService(journey)

    await expect(service.getFormDefinition('id-air')).rejects.toThrow(
      'backend down'
    )
    await expect(service.getFormDefinition('id-air')).resolves.toEqual({
      name: 'definition'
    })
  })

  test('has no form secrets', async () => {
    await expect(createFormsService(journey).getFormSecret()).resolves.toBe('')
  })

  test('takes the team email from config', async () => {
    const form = await createFormsService(journey).getFormMetadata('air')

    expect(form.teamEmail).toBe(config.get('forms.teamEmail'))
    expect(form.notificationEmail).toBe(config.get('forms.teamEmail'))
  })
})

describe('createFormsService for a journey that offers pollutants', () => {
  const pollutantJourney = {
    ...journey,
    pollutantSection: 'pollutant-releases',
    forms: [{ ...journey.forms[0], mediumCode: 'AIR' }]
  }
  const nrwItems = toListItems([
    { pollutantId: 1, name: 'Methane' },
    { pollutantId: 2, name: 'Wales only' }
  ])
  const otherItems = toListItems([{ pollutantId: 1, name: 'Methane' }])

  // A request whose session is kept between calls, as a person's is.
  function makeRequest(session = {}) {
    const store = { facilityReport: { reportId: 'r1' }, ...session }
    return {
      yar: {
        get: vi.fn((key) => store[key]),
        set: vi.fn((key, value) => (store[key] = value))
      }
    }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    loadFormDefinition.mockImplementation(async (_dir, { getListItems }) => ({
      items: await getListItems('pollutants')
    }))
  })

  test("fetches the report's pollutants once for a session and builds the form from them", async () => {
    fetchPollutantItems.mockResolvedValue(nrwItems)
    const request = makeRequest()
    const service = createFormsService(pollutantJourney, {
      getRequest: () => request
    })

    const first = await service.getFormMetadata('air')
    const second = await service.getFormMetadata('air')
    const definition = await service.getFormDefinition(first.id)

    expect(fetchPollutantItems).toHaveBeenCalledTimes(1)
    expect(fetchPollutantItems).toHaveBeenCalledWith({
      reportId: 'r1',
      section: 'pollutant-releases',
      mediumCode: 'AIR'
    })
    expect(second.id).toBe(first.id)
    expect(first.id).toMatch(/^id-air~/)
    expect(definition.items).toEqual(nrwItems)
    expect(await service.getFormMetadataById(first.id)).toMatchObject({
      id: first.id,
      slug: 'air'
    })
  })

  test('builds a separate form for people offered a different list, and shares it between those offered the same', async () => {
    fetchPollutantItems
      .mockResolvedValueOnce(nrwItems)
      .mockResolvedValueOnce(otherItems)
      .mockResolvedValueOnce(nrwItems)
    const requests = [makeRequest(), makeRequest(), makeRequest()]
    let current = 0
    const service = createFormsService(pollutantJourney, {
      getRequest: () => requests[current]
    })

    const ids = []
    for (current = 0; current < requests.length; current++) {
      ids.push((await service.getFormMetadata('air')).id)
    }

    expect(ids[0]).not.toBe(ids[1])
    expect(ids[2]).toBe(ids[0])
    expect((await service.getFormDefinition(ids[1])).items).toEqual(otherItems)
    await service.getFormDefinition(ids[0])
    await service.getFormDefinition(ids[2])
    expect(loadFormDefinition).toHaveBeenCalledTimes(2)
  })

  test('offers each report its own list, though both are opened in one session', async () => {
    fetchPollutantItems
      .mockResolvedValueOnce(nrwItems)
      .mockResolvedValueOnce(otherItems)
    const request = makeRequest()
    const service = createFormsService(pollutantJourney, {
      getRequest: () => request
    })

    const first = await service.getFormMetadata('air')
    request.yar.set('facilityReport', { reportId: 'r2' })
    const second = await service.getFormMetadata('air')
    request.yar.set('facilityReport', { reportId: 'r1' })
    const back = await service.getFormMetadata('air')

    expect(fetchPollutantItems).toHaveBeenCalledTimes(2)
    expect(fetchPollutantItems).toHaveBeenLastCalledWith(
      expect.objectContaining({ reportId: 'r2' })
    )
    expect(second.id).not.toBe(first.id)
    expect(back.id).toBe(first.id)
  })

  test('fetches again when the list kept in the session is not known here', async () => {
    fetchPollutantItems.mockResolvedValue(nrwItems)
    const request = makeRequest({
      offeredPollutantLists: { 'r1: AIR': 'unknown' }
    })
    const service = createFormsService(pollutantJourney, {
      getRequest: () => request
    })

    await service.getFormMetadata('air')

    expect(fetchPollutantItems).toHaveBeenCalledTimes(1)
  })
})

describe('the submission and output services', () => {
  test('the submission service accepts a submission without sending it anywhere', async () => {
    await expect(formSubmissionService.persistFiles()).resolves.toEqual({})
    await expect(formSubmissionService.submit()).resolves.toMatchObject({
      message: 'Form submitted'
    })
  })

  test('the output service does nothing yet', async () => {
    await expect(outputService.submit()).resolves.toBeUndefined()
  })
})
