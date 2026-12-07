import { describe, test, expect, vi, beforeEach } from 'vitest'
import {
  createFormsService,
  formSubmissionService,
  outputService
} from './services.js'
import { loadFormDefinition } from './load-form.js'

vi.mock('./load-form.js', () => ({ loadFormDefinition: vi.fn() }))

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
})

describe('the mock submission and output services', () => {
  test('accept a submission without sending it anywhere', async () => {
    await expect(formSubmissionService.persistFiles()).resolves.toEqual({})
    await expect(formSubmissionService.submit()).resolves.toMatchObject({
      message: 'Form submitted'
    })
    await expect(outputService.submit()).resolves.toBeUndefined()
  })
})
