/**
 * Injected stylesheet. Tokens only; class names use `dsh_fileSearch`.
 */

export const STYLE_ID = 'dsh-file-search-style'

export const cssText = `
.dsh_fileSearch_mask {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  justify-content: center;
  padding-top: 12vh;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);
}
.dsh_fileSearch_panel {
  width: min(640px, calc(100vw - 32px));
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 12px 40px color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent);
  overflow: hidden;
}
.dsh_fileSearch_panelWide {
  width: min(720px, calc(100vw - 32px));
  max-height: 72vh;
}
.dsh_fileSearch_input {
  box-sizing: border-box;
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  padding: 12px 14px;
  font: inherit;
  color: var(--dsw-alias-label-l1);
  background: transparent;
  outline: none;
}
.dsh_fileSearch_list {
  margin: 0;
  padding: 6px 0;
  overflow: auto;
  list-style: none;
}
.dsh_fileSearch_row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 14px;
  cursor: pointer;
  color: var(--dsw-alias-label-l1);
}
.dsh_fileSearch_row[data-active="true"],
.dsh_fileSearch_row:hover {
  background: var(--dsw-alias-s-color-label-default-hover);
}
.dsh_fileSearch_name { font-weight: 600; }
.dsh_fileSearch_rel {
  font-size: 12px;
  color: var(--dsw-alias-label-l3);
}
.dsh_fileSearch_mark { font-weight: 700; }
.dsh_fileSearch_hint,
.dsh_fileSearch_empty {
  padding: 10px 14px;
  font-size: 12px;
  color: var(--dsw-alias-label-l3);
}
.dsh_fileSearch_tab {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.dsh_fileSearch_bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}
.dsh_fileSearch_toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 12px;
}
.dsh_fileSearch_globs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.dsh_fileSearch_field {
  box-sizing: border-box;
  width: 100%;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  padding: 6px 8px;
  font: inherit;
  color: var(--dsw-alias-label-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dsh_fileSearch_results {
  flex: 1;
  min-height: 0;
  overflow: auto;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dsh_fileSearch_fileHead {
  display: flex;
  justify-content: space-between;
  padding: 8px 10px;
  cursor: pointer;
  font-weight: 600;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
}
.dsh_fileSearch_hit {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: 8px;
  padding: 4px 10px 4px 18px;
  cursor: pointer;
  font-family: var(--dsw-font-mono, ui-monospace, monospace);
  font-size: 12px;
}
.dsh_fileSearch_hit:hover { background: var(--dsw-alias-s-color-label-default-hover); }
.dsh_fileSearch_lineNo { color: var(--dsw-alias-label-l3); text-align: right; }
`

export function adoptStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID) !== null) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = cssText
  document.head.append(el)
}
