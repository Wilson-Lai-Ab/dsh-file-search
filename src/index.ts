/**
 * dsh-file-search host: `/file-search/api/files` (filename Quick Open) and
 * `/file-search/api/content` (ripgrep). Session cwd comes from the session
 * store, same rule as better-sidebar.
 */
import type { ContentQuery, FilesQuery } from './contract.ts'
import { resolveRgPath, runRipgrep } from './rg.ts'
import { searchFiles } from './search-files.ts'

export const name = 'dsh-file-search'
export const inject = ['webServer', 'sessions']

export interface SearchHttpRequest {
  url?: string
  method?: string
  [Symbol.asyncIterator](): AsyncIterator<string | Uint8Array>
}

export interface SearchHttpResponse {
  writeHead(status: number, headers?: Record<string, string>): void
  end(body?: string): void
}

interface SearchContext {
  sessions: { get(id: string): { header: { cwd?: string } } | undefined }
  webServer: {
    register(route: {
      kind: 'exact' | 'prefix'
      path: string
      handler: (req: SearchHttpRequest, res: SearchHttpResponse) => void | Promise<void>
    }): () => void
  }
  effect(fn: () => () => void, label?: string): void
}

function writeJson(res: SearchHttpResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

async function readJsonBody(req: SearchHttpRequest): Promise<unknown> {
  const chunks: Uint8Array[] = []
  let total = 0
  for await (const chunk of req) {
    const bytes = typeof chunk === 'string' ? new TextEncoder().encode(chunk) : chunk
    total += bytes.byteLength
    if (total > 1 << 20) throw new Error('request body too large')
    chunks.push(bytes)
  }
  const text = new TextDecoder().decode(Buffer.concat(chunks.map(c => Buffer.from(c))))
  if (text.trim() === '') return {}
  return JSON.parse(text) as unknown
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function requireString(record: Record<string, unknown>, key: string): string {
  const value = record[key]
  if (typeof value !== 'string' || value === '') throw new Error(`missing ${key}`)
  return value
}

function sessionCwdOf(ctx: SearchContext, sessionId: string, clientCwd?: string): string {
  const headerCwd = ctx.sessions.get(sessionId)?.header.cwd
  if (headerCwd !== undefined && headerCwd !== '') return headerCwd
  if (clientCwd !== undefined && clientCwd !== '') return clientCwd
  return process.cwd()
}

function filesQueryOf(record: Record<string, unknown>): FilesQuery {
  return {
    query: typeof record.query === 'string' ? record.query : '',
    maxFiles: typeof record.maxFiles === 'number' ? record.maxFiles : undefined,
  }
}

function contentQueryOf(record: Record<string, unknown>): ContentQuery {
  return {
    query: typeof record.query === 'string' ? record.query : '',
    caseSensitive: record.caseSensitive === true,
    wholeWord: record.wholeWord === true,
    regexp: record.regexp === true,
    include: typeof record.include === 'string' ? record.include : '',
    exclude: typeof record.exclude === 'string' ? record.exclude : '',
    maxHits: typeof record.maxHits === 'number' ? record.maxHits : undefined,
  }
}

export function apply(ctx: SearchContext): void {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/file-search/api',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, error: { code: 'method-error', message: 'method not allowed' } })
        return
      }
      const pathname = new URL(req.url ?? '/', 'http://dsh.internal').pathname
      const method = pathname.startsWith('/file-search/api/') ? pathname.slice('/file-search/api/'.length) : ''
      try {
        const payload = asRecord(await readJsonBody(req))
        const sessionId = requireString(payload, 'sessionId')
        const cwd = sessionCwdOf(ctx, sessionId, typeof payload.cwd === 'string' ? payload.cwd : undefined)
        if (method === 'files') {
          writeJson(res, 200, { ok: true, value: await searchFiles(cwd, filesQueryOf(payload)) })
          return
        }
        if (method === 'content') {
          const query = contentQueryOf(payload)
          if (query.query.trim() === '') {
            writeJson(res, 200, { ok: true, value: { hits: [], truncated: false, timedOut: false } })
            return
          }
          if (query.regexp) {
            try {
              new RegExp(query.query)
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error)
              writeJson(res, 400, { ok: false, error: { code: 'bad-request', message } })
              return
            }
          }
          const rgPath = await resolveRgPath()
          writeJson(res, 200, {
            ok: true,
            value: await runRipgrep(query, cwd, { rgPath, timeoutMs: 8000 }),
          })
          return
        }
        writeJson(res, 404, { ok: false, error: { code: 'not-found', message: `unknown method "${method}"` } })
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        writeJson(res, 400, { ok: false, error: { code: 'bad-request', message } })
      }
    },
  }), 'dsh-file-search: /file-search/api')
}
