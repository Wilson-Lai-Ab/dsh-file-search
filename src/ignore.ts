/**
 * Built-in skip directories (aligned with better-sidebar `shouldSkipFindDir`)
 * plus a root-only `.gitignore` matcher.
 */
import ignore from 'ignore'

export const SKIP_DIRS: ReadonlySet<string> = new Set([
  'node_modules', '.git', 'dist', 'lib', 'coverage', '.pnpm-store',
  'target', 'build', '.next', '.turbo', 'out',
])

export function shouldSkipDir(name: string): boolean {
  return name.startsWith('.') || SKIP_DIRS.has(name)
}

export function parseGitignore(text: string): (rel: string, isDir: boolean) => boolean {
  const ig = ignore({ ignorecase: true })
  ig.add(text)
  return (rel, isDir) => {
    const path = rel.replace(/\\/g, '/')
    return ig.ignores(isDir ? path.replace(/\/?$/, '/') : path)
  }
}
