/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest'
import { apply, SEARCH_TAB_ID } from '../src/client/index.ts'

function baseCtx(extra: Record<string, unknown> = {}): Record<string, unknown> {
  const ctx: Record<string, unknown> = {
    effect: (fn: () => unknown) => {
      const dispose = fn()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    inject: (deps: string[], fn: (scope: Record<string, unknown>) => void) => {
      if (deps.includes('betterSidebar') && extra.betterSidebar !== undefined) {
        fn({ ...ctx, ...extra, get: (name: string) => (extra as Record<string, unknown>)[name] })
      }
    },
    locale: { register: vi.fn(() => () => {}) },
    sessions: { get: () => undefined },
    ...extra,
  }
  return ctx
}

describe('client apply', () => {
  it('does not throw when betterSidebar is missing', () => {
    expect(() => apply(baseCtx() as never)).not.toThrow()
  })

  it('registers a hidden settings tab, not review', () => {
    const registerTab = vi.fn(() => () => {})
    apply(baseCtx({
      betterSidebar: {
        features: ['openFile'],
        registerTab,
        openTab: vi.fn(),
        openFile: vi.fn(),
        getSnapshot: () => ({ sessionId: 's', prefs: { pluginSettings: {} } }),
        subscribeState: () => () => {},
      },
    }) as never)
    expect(registerTab).toHaveBeenCalled()
    const descriptor = registerTab.mock.calls[0]?.[0] as { id: string; hidden?: boolean }
    expect(descriptor.id).toBe(SEARCH_TAB_ID)
    expect(descriptor.hidden).toBe(true)
    expect(descriptor.id).not.toBe('review')
  })
})
