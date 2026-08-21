/**
 * Typed POST wrapper over `/file-search/api/{files,content}`.
 */
import type { ContentQuery, ContentResult, FilesQuery, FilesResult } from '../contract.ts'

export class FileSearchApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export interface SearchScope {
  sessionId: string
  cwd?: string
}

async function post<T>(method: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`/file-search/api/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  const parsed = await res.json() as { ok?: boolean; value?: T; error?: { code?: string; message?: string } }
  if (parsed.ok !== true) {
    throw new FileSearchApiError(parsed.error?.code ?? 'internal', parsed.error?.message ?? 'file-search failed')
  }
  return parsed.value as T
}

export function searchFiles(scope: SearchScope, query: FilesQuery, signal?: AbortSignal): Promise<FilesResult> {
  return post<FilesResult>('files', { ...query, sessionId: scope.sessionId, cwd: scope.cwd }, signal)
}

export function searchContent(scope: SearchScope, query: ContentQuery, signal?: AbortSignal): Promise<ContentResult> {
  return post<ContentResult>('content', { ...query, sessionId: scope.sessionId, cwd: scope.cwd }, signal)
}
