# File Search Implementation Plan

> **For agentic workers:** Pick the execution skill from using-superpowers
> Execution Routing (S = this session, no SDD; M = executing-plans;
> L = subagent-driven-development). Do not default to SDD. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `dsh-file-search` (Mod+K Quick Open + sidebar ripgrep tab) and add optional line reveal to `dsh-better-sidebar.openFile`.

**Architecture:** Two repos. `DSH-better-sidebar` only grows `openFile(..., reveal?)` plus feature flag `fileReveal` (wires the existing `requestReveal` bus). `dsh-file-search` is a standalone host+client plugin: host indexes cwd paths and shells `@vscode/ripgrep`; client registers `dsh-file-search:search` and a document-level palette. No value-import of sidebar source. Explorer search and built-in review stay.

**Tech Stack:** TypeScript, cordis, Typert Remote (same pattern as `dsh-at-file`), `@vscode/ripgrep`, vitest, esbuild, React 18, optional peer `dsh-better-sidebar`.

**Spec:** `docs/superpowers/specs/2026-08-19-file-search-design.md`

## Global Constraints

- Do not delete Explorer filename search or the built-in `review` tab.
- Do not value-import `dsh-better-sidebar` source from the search client (type-only `import type {}` is allowed).
- Do not add `expandPanel`. `Mod+Shift+F` only `openTab`s the search type.
- Recent files live only in client `sessionStorage`, keyed by `sessionId`.
- Search roots must stay inside the session cwd.
- Copy: Chinese product strings in `src/client/locales.ts`; code comments and README in English.
- better-sidebar code changes go on a `feat/*` branch and a PR (see `DSH-better-sidebar/AGENTS.md`).
- Search plugin lives in `/Users/laiweibin/work/workSoftware/dhs-plugins/dsh-file-search` (already a git repo with the spec).
- Follow `dsh-at-file` scaffolding: `name`/`inject`/`apply` host entry, `build.mjs` single-file client, Typert manifest + `$mount`, `ctx.reflect.get('remote.fileSearch')` (never dotted `ctx.remote.fileSearch`).

### File map

**better-sidebar (Task 1 only)**

- Modify: `src/client/service.ts` (`openFile` signature, `SIDEBAR_FEATURES`)
- Modify: `tests/service.spec.ts`, `tests/api-surface.spec.ts`, `tests/consumer-types.ts`

**dsh-file-search**

- Create: `src/fuzzy.ts`, `src/ignore.ts`, `src/index-files.ts`, `src/rg.ts`
- Create: `src/contract.ts`, `src/runtime.ts`, `src/typert.ts`, `src/index.ts`
- Create: `src/client/remote.ts`, `src/client/hotkeys.ts`, `src/client/recent.ts`
- Create: `src/client/palette.tsx`, `src/client/search.tsx`, `src/client/index.ts`
- Create: `src/client/locales.ts`, `src/client/styles.ts`
- Create: package/build/test config copied from `dsh-at-file` and renamed
- Test: `tests/fuzzy.spec.ts`, `tests/ignore.spec.ts`, `tests/index-files.spec.ts`, `tests/rg.spec.ts`, `tests/hotkeys.spec.ts`, `tests/recent.spec.ts`, `tests/apply.client.spec.tsx`

---

### Task 1: better-sidebar `openFile` reveal

**Files:**
- Modify: `DSH-better-sidebar/src/client/service.ts` (`BetterSidebarService.openFile`, implementation around line 740, `SIDEBAR_FEATURES`, JSDoc on features)
- Modify: `DSH-better-sidebar/tests/service.spec.ts` (extend `describe('openFile')`)
- Modify: `DSH-better-sidebar/tests/api-surface.spec.ts` (feature list)
- Modify: `DSH-better-sidebar/tests/consumer-types.ts` (call with fourth arg)
- Modify: `DSH-better-sidebar/docs/external-plugin-guide.md` and `AGENTS.md` §5 `openFile` docs (same signature)

**Interfaces:**
- Consumes: `requestReveal(path, { start, end, selected? })` from `src/client/editor-reveal.ts`
- Produces:

```ts
export interface FileReveal {
  line: number
  endLine?: number
  snippet?: string
}

openFile(scope: SessionScope, path: string, title?: string, reveal?: FileReveal): void
// SIDEBAR_FEATURES includes 'fileReveal'
```

- [ ] **Step 1: Write the failing tests**

In `tests/service.spec.ts` inside `describe('openFile (v0.12.0)')` add:

```ts
it('stashes a reveal range before opening when reveal.line is set', async () => {
  const { requestReveal, takeReveal } = await import('../src/client/editor-reveal.ts')
  takeReveal('/p/src/main.ts')
  const store = createSidebarStore()
  const service = createBetterSidebarService(store)
  service.registerTab({ id: 'editor', title: () => 'Editor', component: () => null })
  store.setSession('s1')
  service.openFile({ sessionId: 's1' }, '/p/src/main.ts', undefined, {
    line: 12,
    endLine: 14,
    snippet: 'foo',
  })
  expect(takeReveal('/p/src/main.ts')).toEqual({ start: 12, end: 14, selected: 'foo' })
})

it('does not stash reveal when the fourth argument is omitted', async () => {
  const { takeReveal } = await import('../src/client/editor-reveal.ts')
  const store = createSidebarStore()
  const service = createBetterSidebarService(store)
  service.registerTab({ id: 'editor', title: () => 'Editor', component: () => null })
  store.setSession('s1')
  service.openFile({ sessionId: 's1' }, '/p/src/other.ts')
  expect(takeReveal('/p/src/other.ts')).toBeUndefined()
})
```

In `tests/api-surface.spec.ts` add `'fileReveal'` to the `for (const feature of [...])` array.

In `tests/consumer-types.ts` add:

```ts
service.openFile({ sessionId: 's1', cwd: '/p' }, '/p/a.csv', 'Data', { line: 3 })
```

- [ ] **Step 2: Run tests to verify they fail**

Run (from `DSH-better-sidebar`):

```bash
pnpm exec vitest run tests/service.spec.ts tests/api-surface.spec.ts
```

Expected: FAIL — `fileReveal` not in `SIDEBAR_FEATURES`; reveal not stashed.

- [ ] **Step 3: Implement**

Export and extend the service (keep the three-arg call working):

```ts
export interface FileReveal {
  line: number
  endLine?: number
  snippet?: string
}
```

Add `'fileReveal'` as the last entry of `SIDEBAR_FEATURES`.

Change `openFile` to:

```ts
import { requestReveal } from './editor-reveal.ts'

const openFile = (
  scope: SessionScope,
  path: string,
  title?: string,
  reveal?: FileReveal,
): void => {
  if (reveal !== undefined && Number.isFinite(reveal.line) && reveal.line >= 1) {
    requestReveal(path, {
      start: reveal.line,
      end: reveal.endLine !== undefined && reveal.endLine >= reveal.line ? reveal.endLine : reveal.line,
      ...(reveal.snippet !== undefined && reveal.snippet !== '' ? { selected: reveal.snippet } : {}),
    })
  }
  openTab({ type: 'editor', title: title ?? baseNameOf(path), path, id: `editor:${path}` }, scope)
}
```

Update the `BetterSidebarService` interface JSDoc and `features` comment to list `'fileReveal'`. Re-export `FileReveal` from the public client service types if `tests/consumer-types.ts` imports from the package face.

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm exec vitest run tests/service.spec.ts tests/api-surface.spec.ts
pnpm typecheck
```

Expected: PASS.

- [ ] **Step 5: Commit on a feat branch**

```bash
cd /Users/laiweibin/work/workSoftware/dhs-plugins/DSH-better-sidebar
git checkout -b feat/openfile-reveal
git add src/client/service.ts tests/service.spec.ts tests/api-surface.spec.ts tests/consumer-types.ts docs/external-plugin-guide.md AGENTS.md
git commit -m "feat: openFile optional line reveal (fileReveal)"
```

Do not delete Explorer search. Open a PR later; search plugin can type-gate on `features.includes('fileReveal')` so it still works against 0.12.2.

---

### Task 2: search plugin scaffold + ignore + fuzzy + path index

**Files:**
- Create: `dsh-file-search/package.json`, `build.mjs`, `tsconfig.json`, `vitest.config.ts`, `dsh.plugin.json`, `cordis.patch.yml`, `.gitignore`
- Create: `src/ignore.ts`, `src/fuzzy.ts`, `src/index-files.ts`
- Test: `tests/ignore.spec.ts`, `tests/fuzzy.spec.ts`, `tests/index-files.spec.ts`

**Interfaces:**
- Consumes: Node `fs/promises.opendir`, workspace temp dirs in tests
- Produces:

```ts
export const SKIP_DIRS: ReadonlySet<string>
export function shouldSkipDir(name: string): boolean
export function parseGitignore(text: string): (rel: string, isDir: boolean) => boolean

export interface FileNameMatch { score: number; indices: number[] }
export function scoreFileNameMatch(query: string, rel: string): FileNameMatch | null

export interface IndexedFile { path: string; rel: string }
export interface IndexFilesResult { files: IndexedFile[]; truncated: boolean }
export function indexFiles(root: string, options: {
  maxFiles: number
  maxMs: number
  now?: () => number
  gitignoreText?: string
  signal?: AbortSignal
}): Promise<IndexFilesResult>
```

Copy `package.json` / `build.mjs` / `tsconfig.json` / `vitest.config.ts` from `dsh-at-file`, then rename every `dsh-at-file` / `atFile` string to `dsh-file-search` / `fileSearch`. `peerDependencies` add optional `dsh-better-sidebar`. Do **not** add `@vscode/ripgrep` until Task 3. `dsh.plugin.json`:

```json
{
  "name": "dsh-file-search",
  "description": "Quick Open and ripgrep search for the DeepSeek Harness web GUI",
  "version": "0.1.0",
  "entry": { "name": "dsh-file-search", "inject": [] },
  "client": { "platform": "web" }
}
```

`cordis.patch.yml`:

```yml
- insert:
    - id: dsh-file-search
      name: dsh-file-search
```

- [ ] **Step 1: Write failing fuzzy + ignore tests**

`tests/fuzzy.spec.ts`:

```ts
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
```

`tests/ignore.spec.ts`:

```ts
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
```

- [ ] **Step 2: Run them — expect FAIL (modules missing)**

```bash
cd /Users/laiweibin/work/workSoftware/dhs-plugins/dsh-file-search
pnpm exec vitest run tests/fuzzy.spec.ts tests/ignore.spec.ts
```

- [ ] **Step 3: Implement `src/ignore.ts` and `src/fuzzy.ts`**

`shouldSkipDir`: `name.startsWith('.')` or name in

`node_modules`, `.git`, `dist`, `lib`, `coverage`, `.pnpm-store`, `target`, `build`, `.next`, `.turbo`, `out`.

`parseGitignore`: trim lines, skip `''` and `#…`. For v1 use the `ignore` package (`pnpm add ignore`) compiled against paths relative to cwd with `{ ignorecase: true }`. `match(rel, isDir)` calls `ig.ignores(isDir ? rel.replace(/\/?$/, '/') : rel)`.

`scoreFileNameMatch`: port the algorithm in `DSH-better-sidebar/src/explorer/fs-find-match.ts` (`scoreAgainst` + basename-only when no `/`). Do not import that file; copy the functions into `src/fuzzy.ts`.

- [ ] **Step 4: Write failing index tests, then implement `indexFiles`**

`tests/index-files.spec.ts` (use `mkdtemp` + real files):

```ts
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { indexFiles } from '../src/index-files.ts'

async function fixture(): Promise<string> {
  const root = join(tmpdir(), `dsh-fs-${Date.now()}`)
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
```

`indexFiles`: DFS with `opendir` (same shape as `dsh-at-file/src/files.ts`). Skip dirs via `shouldSkipDir`. Read `join(root, '.gitignore')` when `gitignoreText` is omitted. Do not follow symlinks. Stop when `files.length >= maxFiles` or `now() > start + maxMs` and set `truncated: true`. Rel paths use `/`.

- [ ] **Step 5: Run tests and commit**

```bash
pnpm install
pnpm exec vitest run tests/fuzzy.spec.ts tests/ignore.spec.ts tests/index-files.spec.ts
git add package.json pnpm-lock.yaml build.mjs tsconfig.json vitest.config.ts dsh.plugin.json cordis.patch.yml src tests .gitignore
git commit -m "feat: fuzzy scoring, ignore rules, and cwd path index"
```

---

### Task 3: ripgrep wrapper + host Remote

**Files:**
- Create: `src/rg.ts`, `src/contract.ts`, `src/runtime.ts`, `src/typert.ts`, `src/index.ts`
- Modify: `package.json` (add `@vscode/ripgrep`, `zod`, host peers like at-file)
- Test: `tests/rg.spec.ts`

**Interfaces:**
- Consumes: `indexFiles`, `scoreFileNameMatch`
- Produces (shared contract + host):

```ts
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

export interface ContentResult {
  hits: ContentHit[]
  truncated: boolean
  timedOut: boolean
}

export function buildRgArgs(query: ContentQuery, cwd: string): string[]
export function parseRgJsonLine(line: string, cwd: string): ContentHit | null
export function runRipgrep(
  query: ContentQuery,
  cwd: string,
  options: {
    rgPath: string
    spawn: typeof import('node:child_process').spawn
    timeoutMs: number
    signal?: AbortSignal
  },
): Promise<ContentResult>
```

Host methods on `FileSearchRuntime` (`super(ctx, 'fileSearch')`):

```ts
@Remote
async files(agent: Agent, query: FilesQuery, signal: AbortSignal): Promise<{ hits: FileHit[]; truncated: boolean }>

@Remote
async content(agent: Agent, query: ContentQuery, signal: AbortSignal): Promise<ContentResult>
```

Resolve cwd from `agent.session.header.cwd`. If missing, throw `'file-search: the session has no workspace directory'`.

`files`: `indexFiles` then `scoreFileNameMatch` for each rel, sort by score desc / rel localeCompare, slice 50.

`content`: empty `query.trim()` → `{ hits: [], truncated: false, timedOut: false }` without spawning. If `regexp` and `new RegExp(query)` throws, throw that error (client shows it under the input). Else `runRipgrep`.

Typert invocations (copy at-file shape): namespace `fileSearch`, methods `files` / `content`, first param lookup `agent` with `typeSymbol: '@deepseek-ai/dsh-session/types#SessionId'`, second param json, `cancellation: { parameter: 'signal' }`.

- [ ] **Step 1: Write failing rg tests**

```ts
import { describe, expect, it } from 'vitest'
import { buildRgArgs, parseRgJsonLine } from '../src/rg.ts'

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
})
```

Add a `runRipgrep` test with a fake `spawn` that writes one JSON match then exits 0, and another that is aborted (fake child must get `kill('SIGTERM')`).

- [ ] **Step 2: Run — expect FAIL**

```bash
pnpm exec vitest run tests/rg.spec.ts
```

- [ ] **Step 3: Implement `src/rg.ts`**

`buildRgArgs` order: `--json`, `--max-count`, `100`, optional `--fixed-strings`, optional `--ignore-case`, optional `--word-regexp`, optional `--glob` include, optional `--glob` `!${exclude}`, query, `.`

`runRipgrep`: `spawn(rgPath, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })`. Buffer stdout, split lines, parse. Cap hits at `query.maxHits ?? 10000` (`truncated: true`). On `signal.abort` or `timeoutMs` (default 8000) `child.kill('SIGTERM')` and set `timedOut` if the timer won. Resolve cwd-relative `path.text` with `join(cwd, rel)` and reject if the resolved path is outside `cwd` (skip that hit).

Resolve binary in runtime via `import { rgPath } from '@vscode/ripgrep'`. If import/stat fails, `content` throws `'file-search: ripgrep binary is missing'`.

- [ ] **Step 4: Wire host `apply`**

`src/index.ts`: `export const name = 'dsh-file-search'`, `export const inject = ['typert']`, `apply` constructs `FileSearchRuntime` and `ctx.typert.register(TYPERT_MANIFEST)`. Config schema (schemastery, like at-file): `maxIndexedFiles` default 20000, `rgHitLimit` default 10000.

- [ ] **Step 5: Tests + commit**

```bash
pnpm exec vitest run tests/rg.spec.ts
git add src/rg.ts src/contract.ts src/runtime.ts src/typert.ts src/index.ts tests/rg.spec.ts package.json
git commit -m "feat: host file and content search remotes"
```

---

### Task 4: client palette, Search tab, hotkeys

**Files:**
- Create: `src/client/remote.ts`, `src/client/hotkeys.ts`, `src/client/recent.ts`
- Create: `src/client/palette.tsx`, `src/client/search.tsx`, `src/client/locales.ts`, `src/client/styles.ts`, `src/client/index.ts`
- Test: `tests/hotkeys.spec.ts`, `tests/recent.spec.ts`, `tests/apply.client.spec.tsx`

**Interfaces:**
- Consumes: `remote.fileSearch.files` / `.content` via `ctx.reflect.get('remote.fileSearch')`; optional `ctx.betterSidebar`
- Produces:

```ts
export function parseHotkey(spec: string): { mod: boolean; shift: boolean; key: string } | null
export function eventMatchesHotkey(event: KeyboardEvent, spec: string): boolean

export function loadRecent(sessionId: string): string[]
export function pushRecent(sessionId: string, path: string): void // max 20, newest first, unique

export const SEARCH_TAB_ID = 'dsh-file-search:search'
```

Hotkey grammar: `Mod+K`, `Mod+Shift+F` (case-insensitive key). `Mod` = meta on Mac / ctrl otherwise (`navigator.platform` starts with `Mac`). Empty spec → disabled. Invalid spec → `null` (caller falls back to default).

`apply` (client):

```ts
export const inject = ['sessions', 'connection', 'remote', 'locale']

export function apply(ctx: ClientContext): void {
  adoptStyles()
  ctx.effect(() => ctx.locale.register('fileSearch', { zh, en }))
  ctx.effect(() => ctx.remote.$mount(FILE_SEARCH_REMOTE))
  const sidebar = (ctx as { betterSidebar?: BetterSidebarService }).betterSidebar
  if (sidebar === undefined) return
  ctx.effect(() => sidebar.registerTab({
    id: SEARCH_TAB_ID,
    title: () => t('searchTitle'),
    order: 15,
    single: true,
    settings: {
      pluginToggles: [
        { key: 'quickOpenKey', type: 'text', title: () => t('quickOpenKey'), placeholder: 'Mod+K' },
        { key: 'contentSearchKey', type: 'text', title: () => t('contentSearchKey'), placeholder: 'Mod+Shift+F' },
      ],
    },
    component: (props) => createElement(SearchView, props),
  }))
  ctx.effect(() => bindHotkeys(ctx, sidebar))
}
```

`bindHotkeys`: capture-phase `keydown` on `document`. Ignore when `event.isComposing` or target is not needed (palette owns arrows only when open). Defaults: `Mod+K` toggles palette; `Mod+Shift+F` calls `sidebar.openTab({ type: SEARCH_TAB_ID })`. Read live specs from `sidebar.getSnapshot().prefs.pluginSettings[SEARCH_TAB_ID]`.

Palette: portal to `document.body`, input + list. Empty query → `loadRecent`. Non-empty → debounce 100ms → `fileSearch.files`. Enter → `sidebar.openFile(scope, path)` then `pushRecent` then close. Show truncated hint when host says so.

Search tab: query input, three checkbox toggles (case / word / regexp), include / exclude inputs. Debounce 200ms. New search `AbortController.abort()`s the previous. Group hits by `path`. File row click → `openFile(scope, path)`. Hit row → if `sidebar.features.includes('fileReveal')` then `openFile(scope, path, undefined, { line, snippet: text.slice(matchStart, matchEnd) })` else `openFile(scope, path)`.

Styles: inject a string (at-file `styles.ts` pattern). Use DSH tokens (`--dsw-alias-*`), no hardcoded theme colors.

- [ ] **Step 1: Write failing hotkey + recent tests**

```ts
import { describe, expect, it } from 'vitest'
import { eventMatchesHotkey, parseHotkey } from '../src/client/hotkeys.ts'

describe('parseHotkey', () => {
  it('parses Mod+Shift+F', () => {
    expect(parseHotkey('Mod+Shift+F')).toEqual({ mod: true, shift: true, key: 'f' })
  })
  it('returns null for garbage and empty', () => {
    expect(parseHotkey('')).toBeNull()
    expect(parseHotkey('Ctrl+Alt+Delete+Plus')).toBeNull()
  })
})
```

`tests/recent.spec.ts`: mock `sessionStorage`, assert cap 20, move-to-front, per-session keys `dsh-file-search:recent:${sessionId}`.

`tests/apply.client.spec.tsx`: call `apply` with a ctx that has no `betterSidebar`; expect no throw. Second case: stub `betterSidebar.registerTab` / `openFile` / `features` and assert tab id is `dsh-file-search:search` (not `review`).

- [ ] **Step 2: Run — expect FAIL**

```bash
pnpm exec vitest run tests/hotkeys.spec.ts tests/recent.spec.ts tests/apply.client.spec.tsx
```

- [ ] **Step 3: Implement client files listed above**

Chinese locale keys at minimum: `searchTitle`, `quickOpenPlaceholder`, `noWorkspace`, `noHits`, `truncated`, `timedOut`, `invalidRegexp`, `caseSensitive`, `wholeWord`, `regexp`, `include`, `exclude`, `quickOpenKey`, `contentSearchKey`.

- [ ] **Step 4: `pnpm run check` (typecheck + tests + build)**

Expected: all green; `lib/client.js` is one ModuleLoader file.

- [ ] **Step 5: Commit**

```bash
git add src/client tests/hotkeys.spec.ts tests/recent.spec.ts tests/apply.client.spec.tsx README.md
git commit -m "feat: Quick Open palette and ripgrep search tab"
```

README (English) + `README.zh.md`: install via `dsh plugin --profile web add` pointing at this package; requires `dsh-better-sidebar`; `Mod+K` / Search tab; optional line jump needs sidebar with `fileReveal`.

---

## Self-review

**Spec coverage**

| Spec section | Task |
|---|---|
| Quick Open Mod+K, recent, fuzzy 50 | 2 + 4 |
| Search tab + Mod+Shift+F no expandPanel | 4 |
| rg flags, limits, cancel, timeout | 3 |
| `openFile` + `fileReveal` | 1 |
| optional peer / no sidebar | 4 |
| root .gitignore + skip dirs | 2 |
| no replace / no shared watcher with local-history | (out of scope — not scheduled) |
| Explorer search untouched | Task 1 constraint |

**Placeholders:** none.

**Types:** `FileHit` / `ContentHit` / `ContentQuery` / `FileReveal` / `SEARCH_TAB_ID` are named once in Task 2–4 and reused as written.

## Execution

Class **M** (one feature, two repos, four reviewable tasks). After this plan is saved, use `executing-plans` unless the human says otherwise.
