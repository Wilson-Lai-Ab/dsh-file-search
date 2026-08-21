/**
 * Sidebar Search tab: ripgrep content hits grouped by file.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { searchContent } from './api.ts'
import { t } from './locales.ts'
import { pushRecent } from './recent.ts'
import type { BetterSidebarService, SessionScope } from './sidebar-face.ts'
import type { ContentHit } from '../contract.ts'

export interface SearchViewProps {
  scope: SessionScope
  visible: boolean
  sidebar: BetterSidebarService
  onClose?: () => void
}

interface FileGroup {
  path: string
  rel: string
  hits: ContentHit[]
}

function groupHits(hits: ContentHit[]): FileGroup[] {
  const map = new Map<string, FileGroup>()
  for (const hit of hits) {
    let group = map.get(hit.path)
    if (group === undefined) {
      group = { path: hit.path, rel: hit.rel, hits: [] }
      map.set(hit.path, group)
    }
    group.hits.push(hit)
  }
  return [...map.values()]
}

function highlightLine(text: string, start: number, end: number): ReactNode {
  const from = Math.max(0, Math.min(start, text.length))
  const to = Math.max(from, Math.min(end, text.length))
  return (
    <>
      {text.slice(0, from)}
      <mark className="dsh_fileSearch_mark">{text.slice(from, to)}</mark>
      {text.slice(to)}
    </>
  )
}

export function SearchView({ scope, visible, sidebar, onClose }: SearchViewProps): ReactNode {
  const [query, setQuery] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [regexp, setRegexp] = useState(false)
  const [include, setInclude] = useState('')
  const [exclude, setExclude] = useState('')
  const [groups, setGroups] = useState<FileGroup[]>([])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [truncated, setTruncated] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (visible) inputRef.current?.focus()
  }, [visible])

  useEffect(() => {
    const q = query.trim()
    if (q === '') {
      setGroups([])
      setTruncated(false)
      setTimedOut(false)
      setError(null)
      return
    }
    if (regexp) {
      try {
        new RegExp(q)
      } catch (err) {
        setError(err instanceof Error ? err.message : t('invalidRegexp'))
        setGroups([])
        return
      }
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchContent(scope, {
        query: q, caseSensitive, wholeWord, regexp, include, exclude,
      }, controller.signal)
        .then((result) => {
          setGroups(groupHits(result.hits))
          setTruncated(result.truncated)
          setTimedOut(result.timedOut)
          setError(null)
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setError(err instanceof Error ? err.message : String(err))
        })
    }, 200)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query, caseSensitive, wholeWord, regexp, include, exclude, scope])

  const canReveal = sidebar.features.includes('fileReveal')
  const hint = useMemo(() => {
    if (error !== null) return error
    if (timedOut) return t('timedOut')
    if (truncated) return t('truncated')
    if (query.trim() !== '' && groups.length === 0) return t('noHits')
    return null
  }, [error, timedOut, truncated, query, groups.length])

  const openFile = (path: string, hit?: ContentHit): void => {
    if (hit !== undefined && canReveal) {
      sidebar.openFile(scope, path, undefined, {
        line: hit.line,
        snippet: hit.text.slice(hit.matchStart, hit.matchEnd),
      })
    } else {
      sidebar.openFile(scope, path)
    }
    pushRecent(scope.sessionId, path)
  }

  const toggle = (path: string): void => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  return (
    <div className="dsh_fileSearch_tab">
      <div className="dsh_fileSearch_bar">
        <input
          ref={inputRef}
          className="dsh_fileSearch_input"
          placeholder={t('contentPlaceholder')}
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              onClose?.()
            }
          }}
        />
        <div className="dsh_fileSearch_toggles">
          <label><input type="checkbox" checked={caseSensitive} onChange={e => setCaseSensitive(e.target.checked)} /> {t('caseSensitive')}</label>
          <label><input type="checkbox" checked={wholeWord} onChange={e => setWholeWord(e.target.checked)} /> {t('wholeWord')}</label>
          <label><input type="checkbox" checked={regexp} onChange={e => setRegexp(e.target.checked)} /> {t('regexp')}</label>
        </div>
        <div className="dsh_fileSearch_globs">
          <input className="dsh_fileSearch_field" placeholder={t('include')} value={include} onChange={e => setInclude(e.target.value)} />
          <input className="dsh_fileSearch_field" placeholder={t('exclude')} value={exclude} onChange={e => setExclude(e.target.value)} />
        </div>
      </div>
      {hint !== null ? <div className="dsh_fileSearch_hint">{hint}</div> : null}
      <ul className="dsh_fileSearch_results">
        {groups.map(group => (
          <li key={group.path}>
            <div className="dsh_fileSearch_fileHead">
              <span onClick={() => openFile(group.path)}>{group.rel}</span>
              <span onClick={() => toggle(group.path)}>{group.hits.length}</span>
            </div>
            {collapsed.has(group.path) ? null : group.hits.map((hit, i) => (
              <div
                key={`${hit.line}-${i}`}
                className="dsh_fileSearch_hit"
                onClick={() => openFile(group.path, hit)}
              >
                <span className="dsh_fileSearch_lineNo">{hit.line}</span>
                <span>{highlightLine(hit.text, hit.matchStart, hit.matchEnd)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}
