/**
 * Score an indexed cwd against a Quick Open query.
 */
import type { FileHit, FilesQuery, FilesResult } from './contract.ts'
import { scoreFileNameMatch } from './fuzzy.ts'
import { indexFiles } from './index-files.ts'

const HIT_LIMIT = 50

export async function searchFiles(
  root: string,
  query: FilesQuery,
  options: { maxFiles: number; maxMs: number; signal?: AbortSignal } = { maxFiles: 20000, maxMs: 2000 },
): Promise<FilesResult> {
  const q = query.query.trim()
  if (q === '') return { hits: [], truncated: false }
  const indexed = await indexFiles(root, {
    maxFiles: query.maxFiles ?? options.maxFiles,
    maxMs: options.maxMs,
    signal: options.signal,
  })
  const hits: FileHit[] = []
  for (const file of indexed.files) {
    const match = scoreFileNameMatch(q, file.rel)
    if (match === null) continue
    hits.push({ path: file.path, rel: file.rel, score: match.score, indices: match.indices })
  }
  hits.sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel))
  return { hits: hits.slice(0, HIT_LIMIT), truncated: indexed.truncated }
}
