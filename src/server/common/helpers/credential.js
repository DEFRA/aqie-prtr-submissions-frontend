import { config } from '#/config/config.js'

export const getCredential = () => {
  return config.get('accessStub.credential') || null
}
