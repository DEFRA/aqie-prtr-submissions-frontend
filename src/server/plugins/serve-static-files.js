import path from 'node:path'
import { config } from '#/config/config.js'
import { statusCodes } from '../common/constants/status-codes.js'

// The forms engine's own browser scripts (autocomplete). They load their
// chunks from a sibling `vendor` folder, so the folder is served as it is.
export const FORMS_ENGINE_SCRIPTS_PATH = '/forms-engine/javascripts'

const staticRouteOptions = () => ({
  auth: false,
  cache: {
    expiresIn: config.get('staticCacheTimeout'),
    privacy: 'private'
  }
})

// Registered in every environment: in development the other assets come from
// the Vite dev server, but these only exist in the forms engine package.
export const serveFormsEngineScripts = {
  plugin: {
    name: 'formsEngineScripts',
    register(server) {
      server.route({
        options: staticRouteOptions(),
        method: 'GET',
        path: `${FORMS_ENGINE_SCRIPTS_PATH}/{param*}`,
        handler: {
          directory: {
            path: path.resolve(
              config.get('root'),
              'node_modules/@defra/forms-engine-plugin/.public/javascripts'
            )
          }
        }
      })
    }
  }
}

export const serveStaticFiles = {
  plugin: {
    name: 'staticFiles',
    register(server) {
      server.route([
        {
          options: staticRouteOptions(),
          method: 'GET',
          path: '/favicon.ico',
          handler(_request, h) {
            return h.response().code(statusCodes.noContent).type('image/x-icon')
          }
        },
        {
          options: staticRouteOptions(),
          method: 'GET',
          path: `${config.get('assetPath')}/{param*}`,
          handler: {
            directory: {
              path: '.',
              redirectToSlash: true
            }
          }
        }
      ])
    }
  }
}
