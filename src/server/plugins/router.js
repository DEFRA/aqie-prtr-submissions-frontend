import inert from '@hapi/inert'

import { health } from '../routes/health/index.js'
import { cookies } from '../routes/cookies/controller.js'
import { operators } from '../routes/operators/index.js'
import { nationalRegulators } from '../routes/national-regulators/index.js'
import {
  serveFormsEngineScripts,
  serveStaticFiles
} from './serve-static-files.js'
import { config } from '#/config/config.js'

export const router = {
  plugin: {
    name: 'router',
    async register(server) {
      await server.register([inert])
      await server.register([serveFormsEngineScripts])
      // Health-check route. Used by platform to check if service is running, do not remove!
      await server.register([health])
      // Cookie consent & policy page
      await server.register([cookies])

      // Modules
      await server.register([operators])
      if (config.get('featureFlags.nationalRegulatorsFeatureEnabled')) {
        await server.register([nationalRegulators])
      }

      // Static assets
      if (!config.get('isProduction') && !config.get('isTest')) {
        await (async () => {
          const createViteServer = (await import('vite')).createServer
          const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom'
          })

          await server.register({
            plugin: (await import('@defra/hapi-connect')).default,
            options: {
              path: '/public',
              middleware: [vite.middlewares]
            }
          })
        })()
      } else {
        server.register(serveStaticFiles)
      }
    }
  }
}
