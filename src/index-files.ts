/**
 * Bounded cwd path index: regular files only, skip builtin dirs, apply
 * the workspace-root `.gitignore`. Does not follow symlinks.
 */
import { opendir, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { parseGitignore, shouldSkipDir } from './ignore.ts'

export interface IndexedFile {
  path: string
  rel: string
}

export interface IndexFilesResult {
  files: IndexedFile[]
  truncated: boolean
}

export async function indexFiles(root: string, options: {
  maxFiles: number
  maxMs: number
  now?: () => number
  gitignoreText?: string
  signal?: AbortSignal
}): Promise<IndexFilesResult> {
  const now = options.now ?? Date.now
  const deadline = now() + options.maxMs
  let gitignoreText = options.gitignoreText
  if (gitignoreText === undefined) {
    try {
      gitignoreText = await readFile(join(root, '.gitignore'), 'utf8')
    } catch {
      gitignoreText = ''
    }
  }
  const ignored = parseGitignore(gitignoreText)
  const files: IndexedFile[] = []
  const stack: string[] = [root]
  let truncated = false

  while (stack.length > 0) {
    options.signal?.throwIfAborted()
    if (now() > deadline || files.length >= options.maxFiles) {
      truncated = true
      break
    }
    const dir = stack.pop()!
    let handle
    try {
      handle = await opendir(dir)
    } catch {
      continue
    }
    const children: string[] = []
    try {
      for await (const dirent of handle) {
        if (now() > deadline || files.length >= options.maxFiles) {
          truncated = true
          break
        }
        if (dirent.isSymbolicLink()) continue
        const abs = join(dir, dirent.name)
        const rel = relative(root, abs).split(sep).join('/')
        if (dirent.isDirectory()) {
          if (shouldSkipDir(dirent.name) || ignored(rel, true)) continue
          children.push(abs)
          continue
        }
        if (!dirent.isFile()) continue
        if (dirent.name.startsWith('.') || ignored(rel, false)) continue
        files.push({ path: abs, rel })
      }
    } catch {
      /* unreadable directory */
    }
    for (let i = children.length - 1; i >= 0; i -= 1) stack.push(children[i]!)
  }

  return { files, truncated }
}
