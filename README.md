# dsh-file-search

Quick Open (`Mod+K`) and a ripgrep content palette (`Mod+Shift+F`) for the DeepSeek Harness web GUI.

Requires **dsh-better-sidebar**. Line jump on a content hit needs a sidebar build that advertises `features.includes('fileReveal')`; older sidebars still open the file.

## Install

```bash
dsh plugin --profile web add file:/absolute/path/to/dsh-file-search
```

or from a packed tarball. Restart / hard-refresh the web GUI.

## Use

- **Quick Open** — `Mod+K` (macOS Cmd, Windows/Linux Ctrl). Fuzzy file names. Empty query shows this session’s recent files (`sessionStorage`, max 20).
- **Content search** — `Mod+Shift+F`. Same centered overlay as Quick Open. Literal / case / word / regexp, include and exclude globs. Click a hit to open the file (and jump to the line when `fileReveal` is present).
- Shortcuts can be changed or cleared on the hidden Search tab’s settings gear. Empty string disables the binding.

Explorer filename search in better-sidebar is unchanged. This plugin does not replace text.
