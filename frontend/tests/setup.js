import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  // Fester Tag für alle Tests, sonst kippen Status wie „Überfällig“ mit der Zeit.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T12:00:00') })
  vi.stubGlobal('confirm', vi.fn(() => true))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

enableAutoUnmount(afterEach)
