import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { extractBaseTranslations } from '@defra/forms-engine-plugin'

// [[name]] in a form file is filled in per form, so air, water and land can
// share the same files.
function fillVariables(text, variables) {
  return text.replaceAll(/\[\[(\w+)\]\]/g, (_match, name) => {
    if (!(name in variables)) {
      throw new Error(`No value for [[${name}]] in the form files`)
    }
    return variables[name]
  })
}

async function readJson(file, variables) {
  return JSON.parse(fillVariables(await readFile(file, 'utf8'), variables))
}

async function readJsonFiles(dir, variables) {
  const names = (await readdir(dir)).filter((name) => name.endsWith('.json'))

  return Promise.all(
    names.sort().map((name) => readJson(path.join(dir, name), variables))
  )
}

// Welsh is the English text plus --CY until the real Welsh content arrives.
function markAsWelsh(node) {
  if (typeof node === 'string') {
    return node ? `${node} --CY` : node
  }

  return Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, markAsWelsh(value)])
  )
}

async function readWelshFiles(dir, variables) {
  try {
    return await readJsonFiles(dir, variables)
  } catch (error) {
    if (error.code === 'ENOENT') {
      return []
    }
    throw error
  }
}

function merge(target, source) {
  const result = { ...target }
  for (const [key, value] of Object.entries(source)) {
    const isObject = value !== null && typeof value === 'object'
    result[key] = isObject ? merge(target[key] ?? {}, value) : value
  }
  return result
}

// A list file with a "source" has no items of its own: they come from the backend.
async function readLists(dir, variables, getListItems) {
  const lists = await readJsonFiles(dir, variables)

  return Promise.all(
    lists.map(async ({ source, ...list }) => {
      return source ? { ...list, items: await getListItems(source) } : list
    })
  )
}

// A form lives in a folder: form.json (form settings), pages/ (one file per
// page, in filename order) and lists/ (one file per list). An optional cy/
// folder holds the real Welsh, one file per page, shaped like the plugin's
// translations ({ pages, components, listItems, ... } keyed by ids). Anything
// without real Welsh yet stays as English plus --CY. The variables fill the
// [[name]] placeholders in every file.
export async function loadFormDefinition(
  dir,
  { getListItems, variables = {} }
) {
  const form = await readJson(path.join(dir, 'form.json'), variables)
  const definition = {
    ...form,
    pages: await readJsonFiles(path.join(dir, 'pages'), variables),
    lists: await readLists(path.join(dir, 'lists'), variables, getListItems)
  }

  const placeholders = markAsWelsh(extractBaseTranslations(definition))
  const welsh = (await readWelshFiles(path.join(dir, 'cy'), variables)).reduce(
    merge,
    placeholders
  )

  return {
    ...definition,
    metadata: { ...form.metadata, translations: { cy: welsh } }
  }
}
