/**
 * Structural better-sidebar face. Type-only import of the real package is
 * allowed; this local shape keeps tests and apply from value-importing it.
 */

export const SEARCH_TAB_ID = 'dsh-file-search:search'

export interface SessionScope {
  sessionId: string
  cwd?: string
}

export interface FileReveal {
  line: number
  endLine?: number
  snippet?: string
}

export interface BetterSidebarService {
  readonly features: readonly string[]
  registerTab(descriptor: {
    id: string
    title: string | (() => string)
    order?: number
    hidden?: boolean
    single?: boolean
    settings?: {
      pluginToggles?: readonly {
        key: string
        title: string | (() => string)
        type?: 'switch' | 'text' | 'number'
        placeholder?: string
      }[]
    }
    component: (props: { scope: SessionScope; visible: boolean }) => unknown
  }): () => void
  openTab(seed: { type: string }, scope?: SessionScope): void
  openFile(scope: SessionScope, path: string, title?: string, reveal?: FileReveal): void
  getSnapshot(): {
    sessionId?: string
    prefs?: { pluginSettings?: Record<string, Record<string, unknown> | undefined> }
  }
  subscribeState(listener: () => void): () => void
}

export function pluginSettingsOf(sidebar: BetterSidebarService): Record<string, unknown> {
  return sidebar.getSnapshot().prefs?.pluginSettings?.[SEARCH_TAB_ID] ?? {}
}

export function stringSetting(blob: Record<string, unknown>, key: string, fallback: string): string {
  const value = blob[key]
  return typeof value === 'string' ? value : fallback
}
