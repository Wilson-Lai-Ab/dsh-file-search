/**
 * Ripgrep argument builder, JSON match parser, and cancellable spawn.
 * The search root is always `.` under the session cwd.
 */
import { spawn as nodeSpawn, type ChildProcess } from 'node:child_process'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import type { ContentHit, ContentQuery, ContentResult } from './contract.ts'

const DEFAULT_MAX_HITS = 10000
const PER_FILE_MAX = 100

export function buildRgArgs(query: ContentQuery, _cwd: string): string[] {
  const args = ['--json', '--max-count', String(PER_FILE_MAX)]
  if (!query.regexp) args.push('--fixed-strings')
  if (!query.caseSensitive) args.push('--ignore-case')
  if (query.wholeWord) args.push('--word-regexp')
  const include = query.include.trim()
  if (include !== '') args.push('--glob', include)
  const exclude = query.exclude.trim()
  if (exclude !== '') args.push('--glob', `!${exclude}`)
  args.push('--', query.query, '.')
  return args
}

export function parseRgJsonLine(line: string, cwd: string): ContentHit | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(line) as unknown
  } catch {
    return null
  }
  if (parsed === null || typeof parsed !== 'object') return null
  const record = parsed as { type?: unknown; data?: unknown }
  if (record.type !== 'match' || record.data === null || typeof record.data !== 'object') return null
  const data = record.data as {
    path?: { text?: unknown }
    line_number?: unknown
    lines?: { text?: unknown }
    submatches?: Array<{ start?: unknown; end?: unknown }>
  }
  const relRaw = data.path?.text
  if (typeof relRaw !== 'string' || relRaw === '') return null
  const rel = relRaw.replace(/\\/g, '/')
  const abs = isAbsolute(rel) ? resolve(rel) : resolve(cwd, rel)
  const root = resolve(cwd)
  const relToRoot = relative(root, abs)
  if (relToRoot.startsWith('..') || isAbsolute(relToRoot)) return null
  if (typeof data.line_number !== 'number') return null
  const textRaw = typeof data.lines?.text === 'string' ? data.lines.text : ''
  const text = textRaw.replace(/\n$/, '')
  const first = data.submatches?.[0]
  const matchStart = typeof first?.start === 'number' ? first.start : 0
  const matchEnd = typeof first?.end === 'number' ? first.end : matchStart
  return {
    path: abs.split(sep).join('/'),
    rel: relToRoot.split(sep).join('/'),
    line: data.line_number,
    text,
    matchStart,
    matchEnd,
  }
}

export interface RunRipgrepOptions {
  rgPath: string
  spawn?: typeof nodeSpawn
  timeoutMs: number
  signal?: AbortSignal
}

export async function runRipgrep(
  query: ContentQuery,
  cwd: string,
  options: RunRipgrepOptions,
): Promise<ContentResult> {
  const spawn = options.spawn ?? nodeSpawn
  const maxHits = query.maxHits ?? DEFAULT_MAX_HITS
  const args = buildRgArgs(query, cwd)
  const child: ChildProcess = spawn(options.rgPath, args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  const hits: ContentHit[] = []
  let truncated = false
  let timedOut = false
  let leftover = ''

  const consume = (chunk: string): void => {
    leftover += chunk
    const lines = leftover.split('\n')
    leftover = lines.pop() ?? ''
    for (const line of lines) {
      if (hits.length >= maxHits) {
        truncated = true
        return
      }
      const hit = parseRgJsonLine(line, cwd)
      if (hit !== null) hits.push(hit)
    }
  }

  return await new Promise<ContentResult>((resolveResult, reject) => {
    let settled = false
    const finish = (error?: Error): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      options.signal?.removeEventListener('abort', onAbort)
      if (error !== undefined) {
        reject(error)
        return
      }
      if (leftover !== '' && hits.length < maxHits) {
        const hit = parseRgJsonLine(leftover, cwd)
        if (hit !== null) hits.push(hit)
      }
      resolveResult({ hits, truncated, timedOut })
    }

    const kill = (): void => {
      child.kill('SIGTERM')
    }

    const onAbort = (): void => {
      kill()
    }

    const timer = setTimeout(() => {
      timedOut = true
      kill()
    }, options.timeoutMs)

    if (options.signal !== undefined) {
      if (options.signal.aborted) {
        kill()
      } else {
        options.signal.addEventListener('abort', onAbort)
      }
    }

    child.stdout?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      consume(chunk)
      if (truncated) kill()
    })
    child.stderr?.resume()
    child.on('error', (error) => {
      finish(error instanceof Error ? error : new Error(String(error)))
    })
    child.on('close', () => {
      finish()
    })
  })
}

export async function resolveRgPath(): Promise<string> {
  const mod = await import('@vscode/ripgrep') as { rgPath?: string }
  if (typeof mod.rgPath !== 'string' || mod.rgPath === '') {
    throw new Error('file-search: ripgrep binary is missing')
  }
  return mod.rgPath
}
