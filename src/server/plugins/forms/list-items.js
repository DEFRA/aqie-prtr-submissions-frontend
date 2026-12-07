import { api } from '#/server/common/helpers/api-client.js'
import { config } from '#/config/config.js'
import { pollutants } from '#/server/mocks/pollutants.js'

const mocks = { '/pollutants': pollutants }

// Items for a form list, from the backend path named in the list's "source".
// To go live, delete the mock import, the mocks map and the first branch.
export async function getListItems(source) {
  const [path] = source.split('?')
  const { items } = config.get('backendApi.mockEnabled')
    ? mocks[path]
    : await api.get(source)

  return items
}
