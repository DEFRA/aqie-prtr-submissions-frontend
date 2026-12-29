import { FACILITIES_PATH } from '#/server/common/constants/operator-paths.js'
import { DEFAULT_LANG, translate } from '#/server/common/helpers/i18n.js'

const TEXT = 'operators.not-responsible'

export const notResponsibleController = {
  handler(request, h) {
    const language = request.app?.language ?? DEFAULT_LANG
    const text = (key) => translate(language, `${TEXT}.${key}`)

    return h.view('operators/not-responsible/index', {
      pageTitle: text('title'),
      backLink: { href: FACILITIES_PATH },
      intro: text('intro'),
      knowResponsible: text('knowResponsible'),
      nextHeading: text('nextHeading'),
      nextRegulator: text('nextRegulator'),
      nextDefra: text('nextDefra'),
      returnLink: text('returnLink'),
      facilitiesPath: FACILITIES_PATH
    })
  }
}
