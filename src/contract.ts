/**
 * Shared search types. Host HTTP `/file-search/api/*` and the client
 * fetch helper speak this shape. File bytes never cross the wire except
 * as the one-line `text` of a content hit.
 */

export interface FileHit {
  path: string
  rel: string
  score: number
  indices: number[]
}

export interface ContentHit {
  path: string
  rel: string
  line: number
  text: string
  matchStart: number
  matchEnd: number
}

export interface FilesQuery {
  query: string
  maxFiles?: number
}

export interface ContentQuery {
  query: string
  caseSensitive: boolean
  wholeWord: boolean
  regexp: boolean
  include: string
  exclude: string
  maxHits?: number
}

export interface FilesResult {
  hits: FileHit[]
  truncated: boolean
}

export interface ContentResult {
  hits: ContentHit[]
  truncated: boolean
  timedOut: boolean
}
