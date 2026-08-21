import { EventEmitter } from 'node:events'
import { describe, expect, it } from 'vitest'
import { buildRgArgs, parseRgJsonLine, runRipgrep } from '../src/rg.ts'

describe('buildRgArgs', () => {
  it('uses fixed-strings unless regexp is on', () => {
    const literal = buildRgArgs({
      query: 'foo.bar', caseSensitive: false, wholeWord: false, regexp: false,
      include: '', exclude: '',
    }, '/proj')
    expect(literal).toContain('--fixed-strings')
    expect(literal).toContain('--json')
    expect(literal).toContain('--ignore-case')
    const re = buildRgArgs({
      query: 'foo.bar', caseSensitive: true, wholeWord: true, regexp: true,
      include: '*.ts', exclude: 'dist/**',
    }, '/proj')
    expect(re).not.toContain('--fixed-strings')
    expect(re).toContain('--word-regexp')
    expect(re).toContain('--glob')
    expect(re).toContain('*.ts')
    expect(re).toContain('!dist/**')
    expect(re).not.toContain('--ignore-case')
  })

  it('never adds a search root outside cwd', () => {
    const args = buildRgArgs({
      query: 'x', caseSensitive: false, wholeWord: false, regexp: false,
      include: '', exclude: '',
    }, '/proj')
    expect(args.at(-1)).toBe('.')
  })
})

describe('parseRgJsonLine', () => {
  it('reads a match message', () => {
    const line = JSON.stringify({
      type: 'match',
      data: {
        path: { text: 'src/a.ts' },
        line_number: 4,
        lines: { text: 'hello foo\n' },
        submatches: [{ start: 6, end: 9 }],
      },
    })
    expect(parseRgJsonLine(line, '/proj')).toEqual({
      path: '/proj/src/a.ts',
      rel: 'src/a.ts',
      line: 4,
      text: 'hello foo',
      matchStart: 6,
      matchEnd: 9,
    })
  })

  it('returns null for non-match types', () => {
    expect(parseRgJsonLine('{"type":"begin"}', '/proj')).toBeNull()
  })

  it('drops a match whose path escapes cwd', () => {
    const line = JSON.stringify({
      type: 'match',
      data: {
        path: { text: '../secret.ts' },
        line_number: 1,
        lines: { text: 'x' },
        submatches: [{ start: 0, end: 1 }],
      },
    })
    expect(parseRgJsonLine(line, '/proj')).toBeNull()
  })
})

class FakeChild extends EventEmitter {
  stdout = new EventEmitter() as EventEmitter & { setEncoding: () => void }
  stderr = new EventEmitter() as EventEmitter & { resume: () => void }
  killed = false
  constructor() {
    super()
    this.stdout.setEncoding = () => {}
    this.stderr.resume = () => {}
  }
  kill(signal?: string): boolean {
    this.killed = true
    this.emit('close', signal === 'SIGTERM' ? 143 : 0)
    return true
  }
}

describe('runRipgrep', () => {
  it('parses one JSON match from a fake child', async () => {
    const child = new FakeChild()
    const spawn = () => {
      queueMicrotask(() => {
        const line = JSON.stringify({
          type: 'match',
          data: {
            path: { text: 'src/a.ts' },
            line_number: 2,
            lines: { text: 'ab\n' },
            submatches: [{ start: 0, end: 2 }],
          },
        })
        child.stdout.emit('data', `${line}\n`)
        child.emit('close', 0)
      })
      return child as unknown as ReturnType<typeof import('node:child_process').spawn>
    }
    const result = await runRipgrep({
      query: 'ab', caseSensitive: false, wholeWord: false, regexp: false,
      include: '', exclude: '',
    }, '/proj', { rgPath: 'rg', spawn, timeoutMs: 8000 })
    expect(result.hits).toHaveLength(1)
    expect(result.hits[0]?.line).toBe(2)
    expect(result.timedOut).toBe(false)
  })

  it('kills the child when the signal aborts', async () => {
    const child = new FakeChild()
    const spawn = () => child as unknown as ReturnType<typeof import('node:child_process').spawn>
    const controller = new AbortController()
    const pending = runRipgrep({
      query: 'x', caseSensitive: false, wholeWord: false, regexp: false,
      include: '', exclude: '',
    }, '/proj', { rgPath: 'rg', spawn, timeoutMs: 8000, signal: controller.signal })
    controller.abort()
    const result = await pending
    expect(child.killed).toBe(true)
    expect(result.hits).toEqual([])
  })
})
