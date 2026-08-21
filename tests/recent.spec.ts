import { afterEach, describe, expect, it } from 'vitest'
import { loadRecent, pushRecent, recentKey } from '../src/client/recent.ts'

const store = new Map<string, string>()

afterEach(() => {
  store.clear()
})

function mockStorage(): void {
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
    removeItem: (key: string) => { store.delete(key) },
  }
  Object.defineProperty(globalThis, 'sessionStorage', { value: storage, configurable: true })
}

describe('recent files', () => {
  it('uses a per-session key', () => {
    expect(recentKey('s1')).toBe('dsh-file-search:recent:s1')
  })

  it('moves a path to the front and caps at 20', () => {
    mockStorage()
    pushRecent('s1', '/a')
    pushRecent('s1', '/b')
    pushRecent('s1', '/a')
    expect(loadRecent('s1')).toEqual(['/a', '/b'])
    for (let i = 0; i < 25; i += 1) pushRecent('s1', `/p${i}`)
    expect(loadRecent('s1')).toHaveLength(20)
    expect(loadRecent('s1')[0]).toBe('/p24')
    expect(loadRecent('s2')).toEqual([])
  })
})
