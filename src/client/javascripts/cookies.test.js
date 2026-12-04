// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

import cookies from './cookies.js'

let xhr

class FakeXhr {
  open = vi.fn()
  setRequestHeader = vi.fn()
  send = vi.fn()

  constructor() {
    xhr = this
  }
}

const renderBanner = (gtmKey = 'GTM-ABC123') => {
  document.body.innerHTML = `
    <form>
      <div class="js-cookies-container" data-crumb="crumb-token" data-gtm-key="${gtmKey}">
        <div class="js-cookies-banner">
          <div class="js-question-banner">
            <button class="js-cookies-button-accept">Accept</button>
            <button class="js-cookies-button-reject">Reject</button>
          </div>
          <div class="js-cookies-accepted" hidden>
            <button type="button" class="js-hide">Hide</button>
          </div>
          <div class="js-cookies-rejected" hidden>
            <button type="button" class="js-hide">Hide</button>
          </div>
        </div>
      </div>
    </form>`
}

const $ = (selector) => document.querySelector(selector)

const sentBody = () => JSON.parse(xhr.send.mock.calls[0][0])

const clearCookies = () => {
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim()
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`
  }
}

describe('cookies', () => {
  beforeEach(() => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.head.innerHTML = ''
    document.body.innerHTML = ''
    delete globalThis.dataLayer
    clearCookies()
  })

  test('accepting shows the accepted banner and loads GTM', () => {
    renderBanner()
    cookies.init()

    $('.js-cookies-button-accept').click()

    expect($('.js-question-banner').hidden).toBe(true)
    expect($('.js-cookies-accepted').hidden).toBe(false)
    expect($('script[src*="gtm.js?id=GTM-ABC123"]')).not.toBeNull()
    expect(globalThis.dataLayer[0].event).toBe('gtm.js')
  })

  test('accepting sends the choice and crumb to the server', () => {
    renderBanner()
    cookies.init()

    $('.js-cookies-button-accept').click()

    expect(xhr.open).toHaveBeenCalledWith('POST', '/cookies', true)
    expect(sentBody()).toEqual({
      analytics: true,
      async: true,
      crumb: 'crumb-token'
    })
  })

  test('does not load GTM when the key is invalid', () => {
    renderBanner('not-a-gtm-key')
    cookies.init()

    $('.js-cookies-button-accept').click()

    expect($('script')).toBeNull()
  })

  test('rejecting deletes only the GA cookies', () => {
    document.cookie = '_ga=1;path=/'
    document.cookie = '_gid=2;path=/'
    document.cookie = 'other=3;path=/'
    renderBanner()
    cookies.init()

    $('.js-cookies-button-reject').click()

    expect($('.js-cookies-rejected').hidden).toBe(false)
    expect(document.cookie).toBe('other=3')
    expect(sentBody().analytics).toBe(false)
  })

  test('removes tabindex when the banner loses focus', () => {
    renderBanner()
    cookies.init()
    $('.js-cookies-button-accept').click()

    $('.js-cookies-accepted').dispatchEvent(new Event('blur'))

    expect($('.js-cookies-accepted').hasAttribute('tabindex')).toBe(false)
  })

  test('does not submit the form when the server accepts the choice', () => {
    renderBanner()
    const submit = vi.spyOn($('form'), 'submit').mockImplementation(() => {})
    cookies.init()
    $('.js-cookies-button-accept').click()

    xhr.status = 200
    xhr.onload()

    expect(submit).not.toHaveBeenCalled()
  })

  test('submits the form when the server rejects the choice', () => {
    renderBanner()
    const submit = vi.spyOn($('form'), 'submit').mockImplementation(() => {})
    cookies.init()
    $('.js-cookies-button-accept').click()

    xhr.status = 403
    xhr.onload()

    expect(submit).toHaveBeenCalledOnce()
  })

  test('submits the form on a network error', () => {
    renderBanner()
    const submit = vi.spyOn($('form'), 'submit').mockImplementation(() => {})
    cookies.init()
    $('.js-cookies-button-reject').click()

    xhr.onerror()

    expect(submit).toHaveBeenCalledOnce()
  })

  test.each(['.js-cookies-accepted', '.js-cookies-rejected'])(
    'the hide button in %s hides the banner',
    (selector) => {
      renderBanner()
      cookies.init()

      $(`${selector} .js-hide`).click()

      expect($('.js-cookies-banner').hidden).toBe(true)
    }
  )

  test('removes stale GA cookies when there is no banner and no GTM', () => {
    document.cookie = '_ga=1;path=/'

    cookies.init()

    expect(document.cookie).toBe('')
  })

  test('keeps GA cookies when GTM is loaded', () => {
    document.cookie = '_ga=1;path=/'
    document.head.innerHTML =
      '<script src="https://www.googletagmanager.com/gtm.js?id=GTM-X"></script>'

    cookies.init()

    expect(document.cookie).toBe('_ga=1')
  })

  test('reloads when the page is restored from the bfcache', () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { hostname: 'localhost', reload })
    cookies.init()

    const event = new Event('pageshow')
    Object.defineProperty(event, 'persisted', { value: true })
    globalThis.dispatchEvent(event)

    expect(reload).toHaveBeenCalled()
  })
})
