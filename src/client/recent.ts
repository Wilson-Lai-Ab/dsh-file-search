/**
 * Session-scoped recent paths. Client-only `sessionStorage`; never written
 * to the host. Newest first, unique, cap 20.
 */

const MAX = 20

export function recentKey(sessionId: string): string {
  return `dsh-file-search:recent:${sessionId}`
}

export function loadRecent(sessionId: string): string[] {
  if (sessionId === '') return []
  try {
    const raw = sessionStorage.getItem(recentKey(sessionId))
    if (raw === null || raw === '') return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && item !== '').slice(0, MAX)
  } catch {
    return []
  }
}

export function pushRecent(sessionId: string, path: string): void {
  if (sessionId === '' || path === '') return
  const next = [path, ...loadRecent(sessionId).filter(item => item !== path)].slice(0, MAX)
  try {
    sessionStorage.setItem(recentKey(sessionId), JSON.stringify(next))
  } catch {
    /* quota / private mode */
  }
}
