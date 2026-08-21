/**
 * Client half: locale, Search tab, Quick Open palette, and document hotkeys.
 * Without better-sidebar the plugin still loads (no throw).
 */
import { createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { ContentPalette } from './content-palette.tsx'
import { Palette } from './palette.tsx'
import { eventMatchesHotkey, parseHotkey } from './hotkeys.ts'
import { SEARCH_TAB_ID, pluginSettingsOf, stringSetting, type BetterSidebarService, type SessionScope } from './sidebar-face.ts'
import { en, NS, t, zh } from './locales.ts'
import { adoptStyles } from './styles.ts'

export { SEARCH_TAB_ID }

const DEFAULT_QUICK = 'Mod+K'
const DEFAULT_CONTENT = 'Mod+Shift+F'

interface LocaleFace {
  register(ns: string, dicts: { zh: typeof zh; en: typeof en }): () => void
}

interface ClientContext {
  effect(fn: () => (() => void) | void, label?: string): void
  inject(deps: string[], fn: (scope: ClientContext) => void | (() => void)): void
  get?(name: string): unknown
  locale: LocaleFace
  sessions?: {
    get?: () => unknown
    list?: { getSnapshot(): { byId: Record<string, { cwd?: string }> } }
  }
}

function typingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return target.isContentEditable
}

function liveScope(ctx: ClientContext, sidebar: BetterSidebarService): SessionScope {
  const sessionId = sidebar.getSnapshot().sessionId ?? ''
  const cwd = ctx.sessions?.list?.getSnapshot().byId[sessionId]?.cwd
  return cwd === undefined || cwd === '' ? { sessionId } : { sessionId, cwd }
}

function bindHotkeys(ctx: ClientContext, sidebar: BetterSidebarService): () => void {
  let paletteOpen = false
  let host: HTMLDivElement | null = null
  let root: Root | null = null

  const closePalette = (): void => {
    paletteOpen = false
    root?.unmount()
    root = null
    host?.remove()
    host = null
  }

  type PaletteKind = 'files' | 'content'
  let kind: PaletteKind = 'files'

  const openPalette = (next: PaletteKind): void => {
    if (paletteOpen && kind === next) {
      closePalette()
      return
    }
    closePalette()
    kind = next
    paletteOpen = true
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    const scope = liveScope(ctx, sidebar)
    root.render(next === 'files'
      ? createElement(Palette, { sidebar, scope, onClose: closePalette })
      : createElement(ContentPalette, { sidebar, scope, onClose: closePalette }))
  }

  const onKey = (event: KeyboardEvent): void => {
    if (event.isComposing || event.defaultPrevented) return
    const blob = pluginSettingsOf(sidebar)
    const quickSpec = stringSetting(blob, 'quickOpenKey', DEFAULT_QUICK)
    const contentSpec = stringSetting(blob, 'contentSearchKey', DEFAULT_CONTENT)
    const quick = parseHotkey(quickSpec) === null && quickSpec !== '' ? DEFAULT_QUICK : quickSpec
    const content = parseHotkey(contentSpec) === null && contentSpec !== '' ? DEFAULT_CONTENT : contentSpec
    if (quick !== '' && eventMatchesHotkey(event, quick)) {
      if (typingTarget(event.target) && !paletteOpen) return
      event.preventDefault()
      event.stopPropagation()
      openPalette('files')
      return
    }
    if (content !== '' && eventMatchesHotkey(event, content)) {
      event.preventDefault()
      event.stopPropagation()
      openPalette('content')
    }
  }

  document.addEventListener('keydown', onKey, true)
  return () => {
    document.removeEventListener('keydown', onKey, true)
    closePalette()
  }
}

export function apply(ctx: ClientContext): void {
  adoptStyles()
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-file-search: dictionaries')
  const attach = (sidebar: BetterSidebarService): void => {
    ctx.effect(() => sidebar.registerTab({
      id: SEARCH_TAB_ID,
      title: () => t('searchTitle'),
      order: 15,
      hidden: true,
      single: true,
      settings: {
        pluginToggles: [
          { key: 'quickOpenKey', type: 'text', title: () => t('quickOpenKey'), placeholder: 'Mod+K' },
          { key: 'contentSearchKey', type: 'text', title: () => t('contentSearchKey'), placeholder: 'Mod+Shift+F' },
        ],
      },
      component: () => null,
    }), 'dsh-file-search: search settings')
    ctx.effect(() => bindHotkeys(ctx, sidebar), 'dsh-file-search: hotkeys')
  }
  // Optional: never read ctx.betterSidebar directly — Cordis throws without inject.
  ctx.inject(['betterSidebar'], (scope) => {
    const sidebar = scope.betterSidebar
      ?? (scope.get?.('betterSidebar') as BetterSidebarService | undefined)
    if (sidebar === undefined) return
    attach(sidebar)
  })
}

export const inject = ['sessions', 'locale']
