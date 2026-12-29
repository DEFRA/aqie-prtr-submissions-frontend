import { startServer } from '#/server/common/helpers/start-server.js'
import { config } from '#/config/config.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'

describe('#serveStaticFiles', () => {
  let server

  describe('When secure context is disabled', () => {
    beforeEach(async () => {
      // Port 0 picks a free port, so the test works while the dev server is running on 3000
      config.set('port', 0)
      server = await startServer()
    })

    afterEach(async () => {
      await server?.stop({ timeout: 0 })
      config.set('port', config.default('port'))
    })

    test('Should serve favicon as expected', async () => {
      const { statusCode } = await server.inject({
        method: 'GET',
        url: '/favicon.ico'
      })

      expect(statusCode).toBe(statusCodes.noContent)
    })

    test('Should serve the forms engine scripts and the chunks they load', async () => {
      const script = await server.inject({
        method: 'GET',
        url: '/forms-engine/javascripts/shared.min.js'
      })
      const chunk = await server.inject({
        method: 'GET',
        url: '/forms-engine/javascripts/vendor/accessible-autocomplete.min.js'
      })

      expect(script.statusCode).toBe(statusCodes.ok)
      expect(chunk.statusCode).toBe(statusCodes.ok)
    })
  })
})
