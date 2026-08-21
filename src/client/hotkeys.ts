/**
 * Hotkey grammar: `Mod+K`, `Mod+Shift+F`. `Mod` is meta on Mac and ctrl
 * elsewhere. Empty / invalid specs disable the binding (caller falls back).
 */

export interface ParsedHotkey {
  mod: boolean
  shift: boolean
  key: string
}

export function parseHotkey(spec: string): ParsedHotkey | null {
  const trimmed = spec.trim()
  if (trimmed === '') return null
  const parts = trimmed.split('+').map(part => part.trim()).filter(part => part !== '')
  if (parts.length === 0 || parts.length > 3) return null
  const keyRaw = parts[parts.length - 1]!
  if (keyRaw.length !== 1) return null
  let mod = false
  let shift = false
  for (const part of parts.slice(0, -1)) {
    const token = part.toLowerCase()
    if (token === 'mod') {
      if (mod) return null
      mod = true
      continue
    }
    if (token === 'shift') {
      if (shift) return null
      shift = true
      continue
    }
    return null
  }
  if (!mod) return null
  return { mod, shift, key: keyRaw.toLowerCase() }
}

export function isMacPlatform(platform = typeof navigator === 'undefined' ? '' : navigator.platform): boolean {
  return platform.startsWith('Mac')
}

export function eventMatchesHotkey(
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey'>,
  spec: string,
  mac = isMacPlatform(),
): boolean {
  const parsed = parseHotkey(spec)
  if (parsed === null) return false
  if (event.key.toLowerCase() !== parsed.key) return false
  if (event.shiftKey !== parsed.shift) return false
  const held = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
  return held === parsed.mod
}
