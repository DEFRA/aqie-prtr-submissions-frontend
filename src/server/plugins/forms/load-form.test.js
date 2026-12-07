import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  writeFile
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { pollutants } from '#/server/mocks/pollutants.js'
import { loadFormDefinition } from './load-form.js'

const source = path.resolve(
  'src/server/routes/operators/facility-report/forms/pollutant-release'
)
const options = { getListItems: async () => pollutants.items }
const PAGE_FILE = '01-what-type-of-release-was-it.json'

describe('loadFormDefinition', () => {
  let dir

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'form-'))
    await cp(source, dir, { recursive: true })
  })

  test('loads pages in filename order and the lists', async () => {
    const definition = await loadFormDefinition(dir, options)

    expect(definition.pages.map((page) => page.path)).toEqual([
      '/what-type-of-release-was-it',
      '/which-pollutant-was-released-to-air',
      '/carbon-dioxide-co2-released-to-air',
      '/summary'
    ])
    expect(definition.lists).toHaveLength(3)
  })

  test('fills a list with a source from the backend and drops the source', async () => {
    const getListItems = vi.fn().mockResolvedValue(pollutants.items)
    const { lists } = await loadFormDefinition(dir, { getListItems })
    const list = lists.find(({ name }) => name === 'JTUkEd')

    expect(getListItems).toHaveBeenCalledWith('/pollutants')
    expect(list.items).toHaveLength(61)
    expect(list).not.toHaveProperty('source')
  })

  test('uses English plus --CY for Welsh until real Welsh exists', async () => {
    const { metadata } = await loadFormDefinition(dir, options)
    const titles = Object.values(metadata.translations.cy.components).map(
      (component) => component.title
    )

    expect(titles).toContain('What type of release was it? --CY')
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
})
