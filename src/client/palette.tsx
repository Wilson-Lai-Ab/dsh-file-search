/**
 * Document-level Quick Open. Empty query lists recent paths; otherwise
 * fuzzy hits from `/file-search/api/files`.
 */
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { searchFiles } from './api.ts'
import { t } from './locales.ts'
import { loadRecent, pushRecent } from './recent.ts'
import type { BetterSidebarService, SessionScope } from './sidebar-face.ts'
import type { FileHit } from '../contract.ts'

export interface PaletteProps {
  sidebar: BetterSidebarService
  scope: SessionScope
  onClose: () => void
}

function baseName(path: string): string {
  const slash = path.replace(/\\/g, '/').lastIndexOf('/')
  return slash === -1 ? path : path.slice(slash + 1)
}

function highlight(text: string, indices: number[], offset: number): ReactNode {
  if (indices.length === 0) return text
  const set = new Set(indices.map(i => i - offset))
  return text.split('').map((ch, i) => (
    set.has(i) ? <mark key={i} className="dsh_fileSearch_mark">{ch}</mark> : ch
  ))
}

export function Palette({ sidebar, scope, onClose }: PaletteProps): ReactNode {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [hits, setHits] = useState<FileHit[]>([])
  const [truncated, setTruncated] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recent = useMemo(() => loadRecent(scope.sessionId), [scope.sessionId])

  useEffect(() => {
    const q = query.trim()
    if (q === '') {
      setHits([])
      setTruncated(false)
      setError(null)
      return
    }
    if (scope.sessionId === '') {
      setError(t('noWorkspace'))
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchFiles(scope, { query: q }, controller.signal)
        .then((result) => {
          setHits(result.hits)
          setTruncated(result.truncated)
          setError(null)
          setActive(0)
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setError(err instanceof Error ? err.message : String(err))
        })
    }, 100)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query, scope])

  const rows: { path: string; rel: string; indices: number[] }[] = query.trim() === ''
    ? recent.map(path => ({ path, rel: path, indices: [] }))
    : hits

  const open = (path: string): void => {
    sidebar.openFile(scope, path)
    pushRecent(scope.sessionId, path)
    onClose()
  }

  const onKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(i => Math.min(i + 1, Math.max(rows.length - 1, 0)))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(i => Math.max(i - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const row = rows[active]
      if (row !== undefined) open(row.path)
    }
  }

  const empty = query.trim() === ''
    ? (recent.length === 0 ? t('noHits') : null)
    : (rows.length === 0 && error === null ? t('noHits') : null)

  return createPortal(
    <div className="dsh_fileSearch_mask" onMouseDown={onClose}>
      <div className="dsh_fileSearch_panel" onMouseDown={event => event.stopPropagation()} role="dialog">
        <input
          className="dsh_fileSearch_input"
          autoFocus
          placeholder={t('quickOpenPlaceholder')}
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={onKey}
        />
        {error !== null ? <div className="dsh_fileSearch_hint">{error}</div> : null}
        {empty !== null ? <div className="dsh_fileSearch_empty">{empty}</div> : (
          <ul className="dsh_fileSearch_list">
            {rows.map((row, index) => {
              const name = baseName(row.rel)
              const offset = row.rel.lastIndexOf('/') + 1
              return (
                <li
                  key={row.path}
                  className="dsh_fileSearch_row"
                  data-active={index === active}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => open(row.path)}
                >
                  <span className="dsh_fileSearch_name">{highlight(name, row.indices, offset)}</span>
                  <span className="dsh_fileSearch_rel">{row.rel}</span>
                </li>
              )
            })}
          </ul>
        )}
        {truncated ? <div className="dsh_fileSearch_hint">{t('truncated')}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
