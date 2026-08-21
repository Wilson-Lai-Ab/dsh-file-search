/**
 * Filename Quick-Open scoring. Browser-safe: no Node fs.
 * Semantics match better-sidebar `fs-find-match` (copied, not imported).
 */

export interface FileNameMatch {
  score: number
  indices: number[]
}

function normalizeRel(rel: string): string {
  return rel.replace(/\\/g, '/')
}

function scoreAgainst(query: string, text: string, indexOffset: number): FileNameMatch | null {
  const q = query.toLowerCase()
  const lower = text.toLowerCase()
  const indices: number[] = []
  let qi = 0
  let score = 0
  let consec = 0
  for (let i = 0; i < lower.length && qi < q.length; i += 1) {
    if (lower[i] !== q[qi]) {
      consec = 0
      continue
    }
    indices.push(i + indexOffset)
    let bonus = 1
    if (i === 0 || text[i - 1] === '/' || text[i - 1] === '-' || text[i - 1] === '_' || text[i - 1] === '.') bonus += 8
    if (consec > 0) bonus += 8
    if (i > 0 && /[a-z]/.test(text[i - 1]!) && /[A-Z]/.test(text[i]!)) bonus += 10
    score += bonus
    consec += 1
    qi += 1
  }
  if (qi < q.length) return null
  if (indices[0] === indexOffset) score += 18
  const lastLocal = indices[indices.length - 1]! - indexOffset
  const after = lastLocal + 1
  if (after < text.length && /[A-Z]/.test(text[after]!)) score += 22
  if (after === text.length || text[after] === '.') score += 16
  score -= (text.length - q.length) * 0.04
  return { score, indices }
}

/**
 * Case-insensitive subsequence. A query without `/` matches the basename
 * only. A query with `/` matches the relative path.
 */
export function scoreFileNameMatch(query: string, rel: string): FileNameMatch | null {
  const q = query.trim()
  if (q === '') return null
  const path = normalizeRel(rel)
  if (q.includes('/') || q.includes('\\')) {
    return scoreAgainst(q.replace(/\\/g, '/'), path, 0)
  }
  const baseStart = path.lastIndexOf('/') + 1
  const match = scoreAgainst(q, path.slice(baseStart), baseStart)
  if (match === null) return null
  return { score: match.score + 24, indices: match.indices }
}
