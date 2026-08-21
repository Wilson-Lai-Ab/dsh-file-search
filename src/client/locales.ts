/**
 * Product copy. Chinese is canonical; English mirrors it.
 */

export const NS = 'fileSearch'

export const zh = {
  searchTitle: '搜索',
  quickOpenPlaceholder: '按文件名打开',
  noWorkspace: '没有工作区',
  noHits: '没有匹配',
  truncated: '结果已截断',
  timedOut: '搜索超时',
  invalidRegexp: '正则无效',
  caseSensitive: '区分大小写',
  wholeWord: '整词',
  regexp: '正则',
  include: '包含',
  exclude: '排除',
  quickOpenKey: 'Quick Open 快捷键',
  contentSearchKey: '内容搜索快捷键',
  recent: '最近打开',
  contentPlaceholder: '在工作区中搜索',
}

export const en: typeof zh = {
  searchTitle: 'Search',
  quickOpenPlaceholder: 'Open by file name',
  noWorkspace: 'No workspace',
  noHits: 'No matches',
  truncated: 'Results truncated',
  timedOut: 'Search timed out',
  invalidRegexp: 'Invalid regular expression',
  caseSensitive: 'Match case',
  wholeWord: 'Whole word',
  regexp: 'Use regular expression',
  include: 'Include',
  exclude: 'Exclude',
  quickOpenKey: 'Quick Open shortcut',
  contentSearchKey: 'Content search shortcut',
  recent: 'Recent',
  contentPlaceholder: 'Search in workspace',
}

export type LocaleKey = keyof typeof zh

let lookup: (key: LocaleKey) => string = key => zh[key]

export function bindLocale(t: (key: string) => string): void {
  lookup = key => t(`${NS}.${key}`)
}

export function t(key: LocaleKey): string {
  return lookup(key)
}
