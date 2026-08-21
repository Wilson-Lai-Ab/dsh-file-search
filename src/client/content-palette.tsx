/**
 * Document-level content search overlay (Mod+Shift+F). Same chrome as
 * Quick Open; results come from ripgrep via SearchView.
 */
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { SearchView } from './search.tsx'
import type { BetterSidebarService, SessionScope } from './sidebar-face.ts'

export interface ContentPaletteProps {
  sidebar: BetterSidebarService
  scope: SessionScope
  onClose: () => void
}

export function ContentPalette({ sidebar, scope, onClose }: ContentPaletteProps): ReactNode {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return createPortal(
    <div className="dsh_fileSearch_mask" onMouseDown={onClose}>
      <div
        className="dsh_fileSearch_panel dsh_fileSearch_panelWide"
        onMouseDown={event => event.stopPropagation()}
        role="dialog"
      >
        <SearchView sidebar={sidebar} scope={scope} visible onClose={onClose} />
      </div>
    </div>,
    document.body,
  )
}
