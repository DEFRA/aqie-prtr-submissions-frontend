import { describe, test, expect, vi, afterEach } from 'vitest'
import { initBackLinks } from './back-link.js'

const setup = () => {
  let onClick
  const link = {
    addEventListener: vi.fn((_event, handler) => {
      onClick = handler
    })
  }
  const root = { querySelectorAll: vi.fn(() => [link]) }
  return { root, link, click: (event) => onClick(event) }
}

describe('initBackLinks', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('uses browser history when there is a previous page', () => {
    const { root, click } = setup()
    const back = vi.fn()
    vi.stubGlobal('history', { length: 2, back })
    const event = { preventDefault: vi.fn() }

    initBackLinks(root)
    click(event)

    expect(root.querySelectorAll).toHaveBeenCalledWith(
      '[data-module="app-back-link"]'
    )
    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(back).toHaveBeenCalledOnce()
  })

  test('follows the link href when there is no history', () => {
    const { root, click } = setup()
    const back = vi.fn()
    vi.stubGlobal('history', { length: 1, back })
    const event = { preventDefault: vi.fn() }

    initBackLinks(root)
    click(event)

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(back).not.toHaveBeenCalled()
  })

  test('defaults to the global document', () => {
    const { root, link } = setup()
    vi.stubGlobal('document', root)

    initBackLinks()

    expect(link.addEventListener).toHaveBeenCalledWith(
      'click',
      expect.any(Function)
    )
  })
})
