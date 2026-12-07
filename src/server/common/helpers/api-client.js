import Boom from '@hapi/boom'
import { withTraceId } from '@defra/hapi-tracing'
import { config } from '#/config/config.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
/**
 * Single entry point for calls to the backend API. It sends the
 * person's credential and the CDP request ID.
 */
export async function callApi(
  path,
  { method = 'GET', body, headers, credential } = {}
) {
  const requestHeaders = { 'content-type': 'application/json', ...headers }
  if (credential) {
    requestHeaders.authorization = `Bearer ${credential}`
  }
  const response = await fetch(`${config.get('backendApi.baseUrl')}${path}`, {
    method,
    // Passes on the CDP request ID, so one click can be followed in both services' logs.
    headers: withTraceId(config.get('tracing.header'), requestHeaders),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(config.get('backendApi.timeout'))
  })
  if (!response.ok) {
    const statusCode =
      response.status < statusCodes.internalServerError
        ? response.status
        : statusCodes.internalServerError
    throw Boom.boomify(
      new Error(`Backend API ${method} ${path} failed with ${response.status}`),
      { statusCode }
    )
  }
  return response.status === statusCodes.noContent ? null : response.json()
}

export const api = {
  get: (path, options) => callApi(path, { ...options, method: 'GET' }),
  post: (path, body, options) =>
    callApi(path, { ...options, method: 'POST', body }),
  put: (path, body, options) =>
    callApi(path, { ...options, method: 'PUT', body })
}
