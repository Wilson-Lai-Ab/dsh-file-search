import { describe, expect, it } from 'vitest'
import { scoreFileNameMatch } from '../src/fuzzy.ts'

describe('scoreFileNameMatch', () => {
  it('matches basename only when the query has no slash', () => {
    expect(scoreFileNameMatch('fb', 'src/FooBar.ts')).not.toBeNull()
    expect(scoreFileNameMatch('src', 'src/FooBar.ts')).toBeNull()
  })

  it('matches the relative path when the query contains a slash', () => {
    expect(scoreFileNameMatch('src/fb', 'src/FooBar.ts')).not.toBeNull()
    expect(scoreFileNameMatch('src\\fb', 'src/FooBar.ts')).not.toBeNull()
  })

  it('returns null for an empty query', () => {
    expect(scoreFileNameMatch('  ', 'a.ts')).toBeNull()
  })

  it('ranks a closer basename above a scattered path-less miss', () => {
    const a = scoreFileNameMatch('main', 'src/main.ts')
    const b = scoreFileNameMatch('main', 'src/m/a/i/n.ts')
    expect(a).not.toBeNull()
    expect(b).toBeNull()
  })
})
