import { describe, expect, it } from 'vitest'
import { parseGitignore, shouldSkipDir } from '../src/ignore.ts'

describe('shouldSkipDir', () => {
  it('skips builtin names and dot directories', () => {
    expect(shouldSkipDir('node_modules')).toBe(true)
    expect(shouldSkipDir('.git')).toBe(true)
    expect(shouldSkipDir('.hidden')).toBe(true)
    expect(shouldSkipDir('src')).toBe(false)
  })
})

describe('parseGitignore', () => {
  it('ignores comments and blank lines', () => {
    const match = parseGitignore('# x\n\n*.log\n')
    expect(match('a.log', false)).toBe(true)
    expect(match('a.ts', false)).toBe(false)
  })

  it('treats a trailing slash as directories only', () => {
    const match = parseGitignore('build/\n')
    expect(match('build', true)).toBe(true)
    expect(match('build', false)).toBe(false)
  })
})
