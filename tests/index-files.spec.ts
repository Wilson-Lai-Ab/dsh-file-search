import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { indexFiles } from '../src/index-files.ts'

async function fixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'dsh-fs-'))
  await mkdir(join(root, 'src'), { recursive: true })
  await mkdir(join(root, 'node_modules', 'x'), { recursive: true })
  await writeFile(join(root, 'src', 'a.ts'), 'a')
  await writeFile(join(root, 'node_modules', 'x', 'b.js'), 'b')
  await writeFile(join(root, '.gitignore'), '*.log\n')
  await writeFile(join(root, 'n.log'), 'n')
  return root
}

describe('indexFiles', () => {
  it('skips builtin dirs and root gitignore matches', async () => {
    const root = await fixture()
    const result = await indexFiles(root, { maxFiles: 100, maxMs: 2000 })
    const rels = result.files.map(f => f.rel).sort()
    expect(rels).toEqual(['src/a.ts'])
    expect(result.truncated).toBe(false)
  })

  it('sets truncated when maxFiles is hit', async () => {
    const root = await fixture()
    await writeFile(join(root, 'src', 'c.ts'), 'c')
    const result = await indexFiles(root, { maxFiles: 1, maxMs: 2000 })
    expect(result.files).toHaveLength(1)
    expect(result.truncated).toBe(true)
  })
})
