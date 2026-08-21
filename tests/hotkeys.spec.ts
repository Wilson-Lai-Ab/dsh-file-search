import { describe, expect, it } from 'vitest'
import { eventMatchesHotkey, parseHotkey } from '../src/client/hotkeys.ts'

describe('parseHotkey', () => {
  it('parses Mod+Shift+F', () => {
    expect(parseHotkey('Mod+Shift+F')).toEqual({ mod: true, shift: true, key: 'f' })
  })
  it('parses Mod+K', () => {
    expect(parseHotkey('Mod+K')).toEqual({ mod: true, shift: false, key: 'k' })
  })
  it('returns null for garbage and empty', () => {
    expect(parseHotkey('')).toBeNull()
    expect(parseHotkey('Ctrl+Alt+Delete+Plus')).toBeNull()
  })
})

describe('eventMatchesHotkey', () => {
  it('matches a parsed spec', () => {
    const event = {
      key: 'k',
      shiftKey: false,
      metaKey: true,
      ctrlKey: false,
    } as KeyboardEvent
    expect(eventMatchesHotkey(event, 'Mod+K', true)).toBe(true)
    expect(eventMatchesHotkey(event, 'Mod+K', false)).toBe(false)
  })
})
