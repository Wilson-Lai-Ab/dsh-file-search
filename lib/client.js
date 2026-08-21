window.__ModuleLoader__.load({ id: 'dsh-file-search', factory: (require) => { var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  SEARCH_TAB_ID: () => SEARCH_TAB_ID,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react4 = require("react");
var import_client = require("react-dom/client");

// src/client/content-palette.tsx
var import_react2 = require("react");
var import_react_dom = require("react-dom");

// src/client/search.tsx
var import_react = require("react");

// src/client/api.ts
var FileSearchApiError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
async function post(method, body, signal) {
  const res = await fetch(`/file-search/api/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal
  });
  const parsed = await res.json();
  if (parsed.ok !== true) {
    throw new FileSearchApiError(parsed.error?.code ?? "internal", parsed.error?.message ?? "file-search failed");
  }
  return parsed.value;
}
function searchFiles(scope, query, signal) {
  return post("files", { ...query, sessionId: scope.sessionId, cwd: scope.cwd }, signal);
}
function searchContent(scope, query, signal) {
  return post("content", { ...query, sessionId: scope.sessionId, cwd: scope.cwd }, signal);
}

// src/client/locales.ts
var NS = "fileSearch";
var zh = {
  searchTitle: "\u641C\u7D22",
  quickOpenPlaceholder: "\u6309\u6587\u4EF6\u540D\u6253\u5F00",
  noWorkspace: "\u6CA1\u6709\u5DE5\u4F5C\u533A",
  noHits: "\u6CA1\u6709\u5339\u914D",
  truncated: "\u7ED3\u679C\u5DF2\u622A\u65AD",
  timedOut: "\u641C\u7D22\u8D85\u65F6",
  invalidRegexp: "\u6B63\u5219\u65E0\u6548",
  caseSensitive: "\u533A\u5206\u5927\u5C0F\u5199",
  wholeWord: "\u6574\u8BCD",
  regexp: "\u6B63\u5219",
  include: "\u5305\u542B",
  exclude: "\u6392\u9664",
  quickOpenKey: "Quick Open \u5FEB\u6377\u952E",
  contentSearchKey: "\u5185\u5BB9\u641C\u7D22\u5FEB\u6377\u952E",
  recent: "\u6700\u8FD1\u6253\u5F00",
  contentPlaceholder: "\u5728\u5DE5\u4F5C\u533A\u4E2D\u641C\u7D22"
};
var en = {
  searchTitle: "Search",
  quickOpenPlaceholder: "Open by file name",
  noWorkspace: "No workspace",
  noHits: "No matches",
  truncated: "Results truncated",
  timedOut: "Search timed out",
  invalidRegexp: "Invalid regular expression",
  caseSensitive: "Match case",
  wholeWord: "Whole word",
  regexp: "Use regular expression",
  include: "Include",
  exclude: "Exclude",
  quickOpenKey: "Quick Open shortcut",
  contentSearchKey: "Content search shortcut",
  recent: "Recent",
  contentPlaceholder: "Search in workspace"
};
var lookup = (key) => zh[key];
function t(key) {
  return lookup(key);
}

// src/client/recent.ts
var MAX = 20;
function recentKey(sessionId) {
  return `dsh-file-search:recent:${sessionId}`;
}
function loadRecent(sessionId) {
  if (sessionId === "") return [];
  try {
    const raw = sessionStorage.getItem(recentKey(sessionId));
    if (raw === null || raw === "") return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => typeof item === "string" && item !== "").slice(0, MAX);
  } catch {
    return [];
  }
}
function pushRecent(sessionId, path) {
  if (sessionId === "" || path === "") return;
  const next = [path, ...loadRecent(sessionId).filter((item) => item !== path)].slice(0, MAX);
  try {
    sessionStorage.setItem(recentKey(sessionId), JSON.stringify(next));
  } catch {
  }
}

// src/client/search.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function groupHits(hits) {
  const map = /* @__PURE__ */ new Map();
  for (const hit of hits) {
    let group = map.get(hit.path);
    if (group === void 0) {
      group = { path: hit.path, rel: hit.rel, hits: [] };
      map.set(hit.path, group);
    }
    group.hits.push(hit);
  }
  return [...map.values()];
}
function highlightLine(text, start, end) {
  const from = Math.max(0, Math.min(start, text.length));
  const to = Math.max(from, Math.min(end, text.length));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    text.slice(0, from),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("mark", { className: "dsh_fileSearch_mark", children: text.slice(from, to) }),
    text.slice(to)
  ] });
}
function SearchView({ scope, visible, sidebar, onClose }) {
  const [query, setQuery] = (0, import_react.useState)("");
  const [caseSensitive, setCaseSensitive] = (0, import_react.useState)(false);
  const [wholeWord, setWholeWord] = (0, import_react.useState)(false);
  const [regexp, setRegexp] = (0, import_react.useState)(false);
  const [include, setInclude] = (0, import_react.useState)("");
  const [exclude, setExclude] = (0, import_react.useState)("");
  const [groups, setGroups] = (0, import_react.useState)([]);
  const [collapsed, setCollapsed] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const [truncated, setTruncated] = (0, import_react.useState)(false);
  const [timedOut, setTimedOut] = (0, import_react.useState)(false);
  const [error, setError] = (0, import_react.useState)(null);
  const inputRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    if (visible) inputRef.current?.focus();
  }, [visible]);
  (0, import_react.useEffect)(() => {
    const q = query.trim();
    if (q === "") {
      setGroups([]);
      setTruncated(false);
      setTimedOut(false);
      setError(null);
      return;
    }
    if (regexp) {
      try {
        new RegExp(q);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("invalidRegexp"));
        setGroups([]);
        return;
      }
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchContent(scope, {
        query: q,
        caseSensitive,
        wholeWord,
        regexp,
        include,
        exclude
      }, controller.signal).then((result) => {
        setGroups(groupHits(result.hits));
        setTruncated(result.truncated);
        setTimedOut(result.timedOut);
        setError(null);
      }).catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
      });
    }, 200);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, caseSensitive, wholeWord, regexp, include, exclude, scope]);
  const canReveal = sidebar.features.includes("fileReveal");
  const hint = (0, import_react.useMemo)(() => {
    if (error !== null) return error;
    if (timedOut) return t("timedOut");
    if (truncated) return t("truncated");
    if (query.trim() !== "" && groups.length === 0) return t("noHits");
    return null;
  }, [error, timedOut, truncated, query, groups.length]);
  const openFile = (path, hit) => {
    if (hit !== void 0 && canReveal) {
      sidebar.openFile(scope, path, void 0, {
        line: hit.line,
        snippet: hit.text.slice(hit.matchStart, hit.matchEnd)
      });
    } else {
      sidebar.openFile(scope, path);
    }
    pushRecent(scope.sessionId, path);
  };
  const toggle = (path) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh_fileSearch_tab", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh_fileSearch_bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "input",
        {
          ref: inputRef,
          className: "dsh_fileSearch_input",
          placeholder: t("contentPlaceholder"),
          value: query,
          onChange: (event) => setQuery(event.target.value),
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              onClose?.();
            }
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh_fileSearch_toggles", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: caseSensitive, onChange: (e) => setCaseSensitive(e.target.checked) }),
          " ",
          t("caseSensitive")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: wholeWord, onChange: (e) => setWholeWord(e.target.checked) }),
          " ",
          t("wholeWord")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: regexp, onChange: (e) => setRegexp(e.target.checked) }),
          " ",
          t("regexp")
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh_fileSearch_globs", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "dsh_fileSearch_field", placeholder: t("include"), value: include, onChange: (e) => setInclude(e.target.value) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "dsh_fileSearch_field", placeholder: t("exclude"), value: exclude, onChange: (e) => setExclude(e.target.value) })
      ] })
    ] }),
    hint !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh_fileSearch_hint", children: hint }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "dsh_fileSearch_results", children: groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh_fileSearch_fileHead", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { onClick: () => openFile(group.path), children: group.rel }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { onClick: () => toggle(group.path), children: group.hits.length })
      ] }),
      collapsed.has(group.path) ? null : group.hits.map((hit, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          className: "dsh_fileSearch_hit",
          onClick: () => openFile(group.path, hit),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh_fileSearch_lineNo", children: hit.line }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: highlightLine(hit.text, hit.matchStart, hit.matchEnd) })
          ]
        },
        `${hit.line}-${i}`
      ))
    ] }, group.path)) })
  ] });
}

// src/client/content-palette.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function ContentPalette({ sidebar, scope, onClose }) {
  (0, import_react2.useEffect)(() => {
    const onKey = (event) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh_fileSearch_mask", onMouseDown: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "div",
      {
        className: "dsh_fileSearch_panel dsh_fileSearch_panelWide",
        onMouseDown: (event) => event.stopPropagation(),
        role: "dialog",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SearchView, { sidebar, scope, visible: true, onClose })
      }
    ) }),
    document.body
  );
}

// src/client/palette.tsx
var import_react3 = require("react");
var import_react_dom2 = require("react-dom");
var import_jsx_runtime3 = require("react/jsx-runtime");
function baseName(path) {
  const slash = path.replace(/\\/g, "/").lastIndexOf("/");
  return slash === -1 ? path : path.slice(slash + 1);
}
function highlight(text, indices, offset) {
  if (indices.length === 0) return text;
  const set = new Set(indices.map((i) => i - offset));
  return text.split("").map((ch, i) => set.has(i) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("mark", { className: "dsh_fileSearch_mark", children: ch }, i) : ch);
}
function Palette({ sidebar, scope, onClose }) {
  const [query, setQuery] = (0, import_react3.useState)("");
  const [active, setActive] = (0, import_react3.useState)(0);
  const [hits, setHits] = (0, import_react3.useState)([]);
  const [truncated, setTruncated] = (0, import_react3.useState)(false);
  const [error, setError] = (0, import_react3.useState)(null);
  const recent = (0, import_react3.useMemo)(() => loadRecent(scope.sessionId), [scope.sessionId]);
  (0, import_react3.useEffect)(() => {
    const q = query.trim();
    if (q === "") {
      setHits([]);
      setTruncated(false);
      setError(null);
      return;
    }
    if (scope.sessionId === "") {
      setError(t("noWorkspace"));
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchFiles(scope, { query: q }, controller.signal).then((result) => {
        setHits(result.hits);
        setTruncated(result.truncated);
        setError(null);
        setActive(0);
      }).catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
      });
    }, 100);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, scope]);
  const rows = query.trim() === "" ? recent.map((path) => ({ path, rel: path, indices: [] })) : hits;
  const open = (path) => {
    sidebar.openFile(scope, path);
    pushRecent(scope.sessionId, path);
    onClose();
  };
  const onKey = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const row = rows[active];
      if (row !== void 0) open(row.path);
    }
  };
  const empty = query.trim() === "" ? recent.length === 0 ? t("noHits") : null : rows.length === 0 && error === null ? t("noHits") : null;
  return (0, import_react_dom2.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh_fileSearch_mask", onMouseDown: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh_fileSearch_panel", onMouseDown: (event) => event.stopPropagation(), role: "dialog", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "input",
        {
          className: "dsh_fileSearch_input",
          autoFocus: true,
          placeholder: t("quickOpenPlaceholder"),
          value: query,
          onChange: (event) => setQuery(event.target.value),
          onKeyDown: onKey
        }
      ),
      error !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh_fileSearch_hint", children: error }) : null,
      empty !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh_fileSearch_empty", children: empty }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "dsh_fileSearch_list", children: rows.map((row, index) => {
        const name = baseName(row.rel);
        const offset = row.rel.lastIndexOf("/") + 1;
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "li",
          {
            className: "dsh_fileSearch_row",
            "data-active": index === active,
            onMouseEnter: () => setActive(index),
            onClick: () => open(row.path),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh_fileSearch_name", children: highlight(name, row.indices, offset) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh_fileSearch_rel", children: row.rel })
            ]
          },
          row.path
        );
      }) }),
      truncated ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh_fileSearch_hint", children: t("truncated") }) : null
    ] }) }),
    document.body
  );
}

// src/client/hotkeys.ts
function parseHotkey(spec) {
  const trimmed = spec.trim();
  if (trimmed === "") return null;
  const parts = trimmed.split("+").map((part) => part.trim()).filter((part) => part !== "");
  if (parts.length === 0 || parts.length > 3) return null;
  const keyRaw = parts[parts.length - 1];
  if (keyRaw.length !== 1) return null;
  let mod = false;
  let shift = false;
  for (const part of parts.slice(0, -1)) {
    const token = part.toLowerCase();
    if (token === "mod") {
      if (mod) return null;
      mod = true;
      continue;
    }
    if (token === "shift") {
      if (shift) return null;
      shift = true;
      continue;
    }
    return null;
  }
  if (!mod) return null;
  return { mod, shift, key: keyRaw.toLowerCase() };
}
function isMacPlatform(platform = typeof navigator === "undefined" ? "" : navigator.platform) {
  return platform.startsWith("Mac");
}
function eventMatchesHotkey(event, spec, mac = isMacPlatform()) {
  const parsed = parseHotkey(spec);
  if (parsed === null) return false;
  if (event.key.toLowerCase() !== parsed.key) return false;
  if (event.shiftKey !== parsed.shift) return false;
  const held = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  return held === parsed.mod;
}

// src/client/sidebar-face.ts
var SEARCH_TAB_ID = "dsh-file-search:search";
function pluginSettingsOf(sidebar) {
  return sidebar.getSnapshot().prefs?.pluginSettings?.[SEARCH_TAB_ID] ?? {};
}
function stringSetting(blob, key, fallback) {
  const value = blob[key];
  return typeof value === "string" ? value : fallback;
}

// src/client/styles.ts
var STYLE_ID = "dsh-file-search-style";
var cssText = `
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
`;
function adoptStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID) !== null) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = cssText;
  document.head.append(el);
}

// src/client/index.ts
var DEFAULT_QUICK = "Mod+K";
var DEFAULT_CONTENT = "Mod+Shift+F";
function typingTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}
function liveScope(ctx, sidebar) {
  const sessionId = sidebar.getSnapshot().sessionId ?? "";
  const cwd = ctx.sessions?.list?.getSnapshot().byId[sessionId]?.cwd;
  return cwd === void 0 || cwd === "" ? { sessionId } : { sessionId, cwd };
}
function bindHotkeys(ctx, sidebar) {
  let paletteOpen = false;
  let host = null;
  let root = null;
  const closePalette = () => {
    paletteOpen = false;
    root?.unmount();
    root = null;
    host?.remove();
    host = null;
  };
  let kind = "files";
  const openPalette = (next) => {
    if (paletteOpen && kind === next) {
      closePalette();
      return;
    }
    closePalette();
    kind = next;
    paletteOpen = true;
    host = document.createElement("div");
    document.body.append(host);
    root = (0, import_client.createRoot)(host);
    const scope = liveScope(ctx, sidebar);
    root.render(next === "files" ? (0, import_react4.createElement)(Palette, { sidebar, scope, onClose: closePalette }) : (0, import_react4.createElement)(ContentPalette, { sidebar, scope, onClose: closePalette }));
  };
  const onKey = (event) => {
    if (event.isComposing || event.defaultPrevented) return;
    const blob = pluginSettingsOf(sidebar);
    const quickSpec = stringSetting(blob, "quickOpenKey", DEFAULT_QUICK);
    const contentSpec = stringSetting(blob, "contentSearchKey", DEFAULT_CONTENT);
    const quick = parseHotkey(quickSpec) === null && quickSpec !== "" ? DEFAULT_QUICK : quickSpec;
    const content = parseHotkey(contentSpec) === null && contentSpec !== "" ? DEFAULT_CONTENT : contentSpec;
    if (quick !== "" && eventMatchesHotkey(event, quick)) {
      if (typingTarget(event.target) && !paletteOpen) return;
      event.preventDefault();
      event.stopPropagation();
      openPalette("files");
      return;
    }
    if (content !== "" && eventMatchesHotkey(event, content)) {
      event.preventDefault();
      event.stopPropagation();
      openPalette("content");
    }
  };
  document.addEventListener("keydown", onKey, true);
  return () => {
    document.removeEventListener("keydown", onKey, true);
    closePalette();
  };
}
function apply(ctx) {
  adoptStyles();
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-file-search: dictionaries");
  const attach = (sidebar) => {
    ctx.effect(() => sidebar.registerTab({
      id: SEARCH_TAB_ID,
      title: () => t("searchTitle"),
      order: 15,
      hidden: true,
      single: true,
      settings: {
        pluginToggles: [
          { key: "quickOpenKey", type: "text", title: () => t("quickOpenKey"), placeholder: "Mod+K" },
          { key: "contentSearchKey", type: "text", title: () => t("contentSearchKey"), placeholder: "Mod+Shift+F" }
        ]
      },
      component: () => null
    }), "dsh-file-search: search settings");
    ctx.effect(() => bindHotkeys(ctx, sidebar), "dsh-file-search: hotkeys");
  };
  ctx.inject(["betterSidebar"], (scope) => {
    const sidebar = scope.betterSidebar ?? scope.get?.("betterSidebar");
    if (sidebar === void 0) return;
    attach(sidebar);
  });
}
var inject = ["sessions", "locale"];
return module.exports; } });
//# sourceMappingURL=client.js.map
