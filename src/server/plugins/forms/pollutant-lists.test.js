import { describe, test, expect, vi } from 'vitest'
import { config } from '#/config/config.js'
import { api } from '#/server/common/helpers/api-client.js'
import {
  fetchPollutantItems,
  listKey,
  toGuid,
  toListItems
} from './pollutant-lists.js'

vi.mock('#/server/common/helpers/api-client.js', () => ({
  api: { get: vi.fn() }
}))

const GUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const RESPONSE = {
  pollutants: [
    {
      pollutantId: 92,
      name: '1,2-dichloroethane (DCE)',
      categoryDescription: 'A'
    },
    { pollutantId: 44, name: 'Atrazine', categoryDescription: null }
  ]
}

describe('toGuid', () => {
  test('makes a GUID, the same one every time for a pollutant', () => {
    expect(toGuid(92)).toMatch(GUID)
    expect(toGuid(92)).toBe(toGuid(92))
    expect(toGuid(92)).not.toBe(toGuid(44))
  })
})

describe('toListItems', () => {
  test('shows and saves the name, with a GUID for the engine', () => {
    expect(toListItems(RESPONSE.pollutants)).toEqual([
      {
        id: toGuid(92),
        text: '1,2-dichloroethane (DCE)',
        value: '1,2-dichloroethane (DCE)'
      },
      { id: toGuid(44), text: 'Atrazine', value: 'Atrazine' }
    ])
  })
})

describe('listKey', () => {
  test('is the same for the same pollutants and differs when one is added', () => {
    const items = toListItems(RESPONSE.pollutants)

    expect(listKey(items)).toBe(listKey([...items]))
    expect(listKey(items)).not.toBe(listKey(items.slice(1)))
  })
})

describe('fetchPollutantItems', () => {
  test("asks for the report's release pollutants of a medium with the credential", async () => {
    config.set('accessStub.credential', 'stub-several-facilities')
    api.get.mockResolvedValue(RESPONSE)

    const items = await fetchPollutantItems({
      reportId: 'r1',
      section: 'pollutant-releases',
      mediumCode: 'AIR'
    })

    expect(api.get).toHaveBeenCalledWith(
      '/pollutants?reportId=r1&section=pollutant-releases&mediumCode=AIR',
      { credential: 'stub-several-facilities' }
    )
    expect(items).toHaveLength(2)
    config.set('accessStub.credential', '')
  })

  test('sends no medium for a section that has none', async () => {
    api.get.mockResolvedValue(RESPONSE)

    await fetchPollutantItems({
      reportId: 'r1',
      section: 'pollutant-transfers'
    })

    expect(api.get).toHaveBeenLastCalledWith(
      '/pollutants?reportId=r1&section=pollutant-transfers',
      expect.anything()
    )
  })
})
