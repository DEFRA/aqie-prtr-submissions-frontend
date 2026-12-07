import { vi } from 'vitest'
import { getTraceId } from '@defra/hapi-tracing'
import { loggerOptions } from './logger-options.js'

vi.mock('@defra/hapi-tracing', () => ({ getTraceId: vi.fn() }))

test('adds the trace id when there is one', () => {
  getTraceId.mockReturnValue('abc')
  expect(loggerOptions.mixin()).toEqual({ trace: { id: 'abc' } })
})

test('adds nothing when there is no trace id', () => {
  getTraceId.mockReturnValue(null)
  expect(loggerOptions.mixin()).toEqual({})
})
