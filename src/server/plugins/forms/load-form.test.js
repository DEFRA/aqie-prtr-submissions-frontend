import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { pollutants } from './fixtures/pollutants.js'
import { loadFormDefinition } from './load-form.js'
import { toListItems } from './pollutant-lists.js'

const source = path.resolve(
  'src/server/routes/operators/facility-report/forms/pollutant-release'
)
const options = {
  getListItems: async () => toListItems(pollutants.pollutants),
  variables: { releaseType: 'air' }
}
const PAGE_FILE = '01-select-pollutant.json'

describe('loadFormDefinition', () => {
  let dir

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'form-'))
    await cp(source, dir, { recursive: true })
  })

  test('loads pages in filename order and the lists', async () => {
    const definition = await loadFormDefinition(dir, options)

    expect(definition.pages.map((page) => page.path)).toEqual([
      '/select-pollutant',
      '/amount',
      '/accidental-amount',
      '/data-source',
      '/measurement-method',
      '/calculation-method',
      '/check-answers'
    ])
    expect(definition.lists).toHaveLength(5)
  })

  test('fills a list with a source from the backend and drops the source', async () => {
    const getListItems = vi
      .fn()
      .mockResolvedValue(toListItems(pollutants.pollutants))
    const { lists } = await loadFormDefinition(dir, {
      ...options,
      getListItems
    })
    const list = lists.find(({ name }) => name === 'JTUkEd')

    expect(getListItems).toHaveBeenCalledWith('pollutants')
    expect(list.items).toHaveLength(61)
    expect(list).not.toHaveProperty('source')
  })

  test('fills the [[releaseType]] placeholder differently for each form', async () => {
    const water = await loadFormDefinition(dir, {
      ...options,
      variables: { releaseType: 'water' }
    })
    const [question] = water.pages[0].components

    expect(question.title).toBe('Which pollutant was released to water?')
    expect(JSON.stringify(water)).not.toContain('[[')
  })

  test('refuses a placeholder that has no value', async () => {
    await expect(
      loadFormDefinition(dir, { ...options, variables: {} })
    ).rejects.toThrow('No value for [[releaseType]]')
  })

  test('uses English plus --CY for Welsh until real Welsh exists', async () => {
    const { metadata } = await loadFormDefinition(dir, options)
    const titles = Object.values(metadata.translations.cy.components).map(
      (component) => component.title
    )

    expect(titles).toContain('Which pollutant was released to air? --CY')
  })

  test('every id in the cy/ files exists in the form', async () => {
    const { pages, lists } = await loadFormDefinition(dir, options)
    const ids = new Set([
      ...pages.flatMap((page) => [
        page.id,
        ...(page.components ?? []).map((c) => c.id)
      ]),
      ...lists.flatMap((list) => list.items.map((item) => item.id))
    ])
    const names = await readdir(path.join(dir, 'cy'))

    expect(names.length).toBeGreaterThan(0)
    for (const name of names) {
      const welsh = JSON.parse(await readFile(path.join(dir, 'cy', name)))
      const unknown = Object.values(welsh)
        .flatMap(Object.keys)
        .filter((id) => !ids.has(id))

      expect(unknown, name).toEqual([])
    }
  })

  test('real Welsh from a cy/ page file replaces only what it provides', async () => {
    const page = JSON.parse(await readFile(path.join(dir, 'pages', PAGE_FILE)))
    const questionId = page.components[0].id
    await mkdir(path.join(dir, 'cy'), { recursive: true })
    await writeFile(
      path.join(dir, 'cy', PAGE_FILE),
      JSON.stringify({
        components: { [questionId]: { title: 'Pa fath o ryddhad oedd e?' } }
      })
    )

    const { cy } = (await loadFormDefinition(dir, options)).metadata
      .translations

    expect(cy.components[questionId].title).toBe('Pa fath o ryddhad oedd e?')
    expect(cy.listItems).toBeDefined()
    expect(Object.values(cy.listItems)[0].text).toMatch(/--CY$/)
  })

  test('passes on an error reading the cy/ folder other than it being missing', async () => {
    await rm(path.join(dir, 'cy'), { recursive: true, force: true })
    await writeFile(path.join(dir, 'cy'), 'not a folder')

    await expect(loadFormDefinition(dir, options)).rejects.toThrow()
  })

  test('works without a cy/ folder', async () => {
    await rm(path.join(dir, 'cy'), { recursive: true, force: true })

    const { metadata } = await loadFormDefinition(dir, options)

    expect(Object.keys(metadata.translations.cy.components)).not.toHaveLength(0)
  })
})
