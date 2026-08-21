# dsh-file-search 设计

**日期**：2026-08-19  
**状态**：已批准，待用户审阅本文件后进入实施计划  
**包名**：`dsh-file-search`  
**范围**：独立插件——快捷键 Quick Open（文件名模糊）+ 侧栏 ripgrep 内容搜索  
**非目标**：不删除 better-sidebar 的 Explorer 搜索；不做替换；不把本插件做进 sidebar 仓库

---

## 1. 背景与决定

`DSH-better-sidebar` 的 Explorer 只有一行文件名模糊（host `fs.find` + `scoreFileNameMatch`），没有 VS Code 式 `Ctrl+P` 浮层，也没有内容搜索。

本插件单独安装，作为 sidebar 的**扩展插件**（`registerTab` + `openFile`），不是 sidebar 仓内模块。一次安装同时提供：

- **Quick Open**：默认 `Mod+K` 居中浮层，文件名模糊，回车打开文件。
- **Search tab**：侧栏内容搜索，host 调用打包的 `@vscode/ripgrep`。

曾考虑两个 npm 包。否决：忽略规则、打开文件、cwd 必须共享。  
曾考虑只调 PATH 上的 `rg`。否决：没装 rg 时内容搜索不可用。  
曾考虑 v1 不跳行。否决：内容搜索点结果不跳行不像 VS Code。本轮**唯一**允许改 sidebar 的是给 `openFile` 增加可选行号 reveal。

审查 / Local History 是另一个包（`dsh-local-history`），本插件不读其快照。

---

## 2. 产品行为

### 2.1 Quick Open

- 默认快捷键：`Mod+K`（macOS Cmd，Windows/Linux Ctrl）。设置可改或清空（清空 = 关闭）。
- 输入框聚焦或 IME 组字时不抢键。
- 再按一次同一快捷键或 `Esc` 或点遮罩：关闭。
- 浮层是 document 级 fixed 面板，不是 sidebar tab。
- 空查询：本会话最近打开过的路径（`sessionStorage`，最多 20 条，按 `sessionId` 隔离）。
- 有查询：模糊命中，最多 50 条。一行 = 加粗匹配的文件名 + 灰色相对路径。
- `↑` `↓` 选择，Enter 打开并关闭浮层。
- 打开：`ctx.betterSidebar.openFile(scope, path)`，不传行号。
- 无 cwd：空态「没有工作区」。没装 sidebar：不绑定快捷键。

### 2.2 Search tab

- tab id：`dsh-file-search:search`，标题「搜索」，单实例，`+` 菜单可见。
- `Mod+Shift+F`（可改 / 可关）：`openTab` 本类型并聚焦查询框。v1 **不**给 sidebar 再加 `expandPanel`：面板若是折叠的，tab 仍会挂上，用户展开侧栏即可看到。设置说明里写一句。
- 查询栏：字符串；大小写 / 整词 / 正则（默认全关 = 字面量）；包含 glob；排除 glob。
- 空查询不启动 rg。输入防抖 200ms。新查询杀掉上一次 rg 进程。
- 结果按文件分组、可折叠；文件行显示命中数；命中行显示行号 + 一行上下文 + 高亮。
- 点文件行：`openFile(path)`。点命中行：`openFile(path, title?, { line, snippet })`。
- 无 `fileReveal` 能力时退化为只打开文件，不崩。
- v1 不做：替换、内嵌预览、Search Editor、多根、符号搜索、在文件名里搜（那是 Quick Open）。

### 2.3 和现有 Explorer 搜索

两套并存。本插件稳定前不删 Explorer 那一行。

---

## 3. 架构

形态对齐 `dsh-at-file`：host + 单文件 client，`cordis.patch.yml` 挂载。`dsh-better-sidebar` 为 optional peer。client 禁止 value-import sidebar 源码。

```
dsh-file-search/
  src/index.ts           host 入口：索引 + rg API
  src/ignore.ts          内置 skip + 根目录 .gitignore
  src/fuzzy.ts           文件名打分（无 Node，可单测）
  src/index-files.ts     cwd 路径索引（上限 / 超时 / 监视增量）
  src/rg.ts              解析 @vscode/ripgrep 二进制、参数、JSON、取消
  src/client/index.ts    快捷键 + registerTab
  src/client/palette.tsx Quick Open
  src/client/search.tsx  Search tab
```

**自有 host API**（不挂 `/sidebar/api`），至少：

- `search.files`：`{ sessionId, query }` → 打分后的路径列表（host 用 `ctx.sessions` 把 sessionId 收成 cwd，与 sidebar / at-file 相同）  
- `search.content`：`{ sessionId, query, caseSensitive, wholeWord, regexp, include, exclude }` → 命中数组；支持取消。按文件分组只在 client 做。  
- 最近打开：**只**存在 client `sessionStorage`，key 带 `sessionId`，不写 host。

**数据流**

```
Mod+K ──► palette ──► search.files（索引 + fuzzy）──► openFile(path)
Mod+Shift+F / +菜单 ──► Search tab ──► search.content（rg）──► openFile(path, reveal)
```

---

## 4. 索引与模糊

- 根：当前会话 cwd。只收文件。
- 忽略：与 sidebar `shouldSkipFindDir` 对齐的内置目录（`node_modules`、`.git`、`dist`、`lib`、`coverage`、`.pnpm-store`、`target`、`build`、`.next`、`.turbo`、`out`，以及以 `.` 开头的目录）+ **仅**工作区根的 `.gitignore`（v1 不递归嵌套 gitignore）。
- 首次打开 palette 或 cwd 变化时建索引；之后对 cwd 做路径级监视增量（只记路径，不存全文）。与 `dsh-local-history` **不**共享监视进程。
- 上限：最多访问 20000 个文件；扫描超时 2s，返回已扫到的并标记不完整。
- 打分（复制语义，不复制 sidebar 文件）：
  - 无 `/`：只匹配 basename。
  - 有 `/`：匹配相对路径（`\` 先归一成 `/`）。
  - 大小写不敏感子序列；路径边界 / 连续 / 驼峰加分。
  - 同分：路径更短优先，再 localeCompare。

---

## 5. ripgrep

- 二进制：`@vscode/ripgrep` 解析出的 `rg`。不依赖用户 PATH。
- cwd = 会话 cwd。参数禁止把搜索根指到 cwd 外。
- 默认字面量：把查询按 rg 固定字符串传（`--fixed-strings`）；打开「正则」后去掉该项，查询当正则，非法正则返回内联错误、不启动。
- 大小写：关 → `--ignore-case`；开 → 默认敏感。
- 整词：`--word-regexp`。
- 包含 / 排除：`--glob` / `--glob !…`。空则不加。
- 尊重 rg 默认 gitignore；不传 `--hidden`（点文件默认不搜，除非 glob 显式包含）。
- `--json`；每文件 `--max-count 100`；整次最多 10000 条命中；超时 8s 杀进程。
- 输出解析 JSON 消息，聚成 `{ path, line, text, matchStart, matchEnd }[]`，client 再按文件分组。
- 二进制缺失、非 0 且无有效 stdout、超时：tab 内错误或「已超时 / 已截断」，保留已收到的行。

---

## 6. better-sidebar 小改动

**仅加能力：**

```ts
openFile(
  scope: SessionScope,
  path: string,
  title?: string,
  reveal?: { line: number; endLine?: number; snippet?: string },
): void
```

- 现有三参调用行为不变。
- `reveal.line` 存在时：`requestReveal(path, { start: line, end: endLine ?? line, selected: snippet })`，再按原逻辑 `openTab` editor。
- `features` 增加 `'fileReveal'`（只增不删）。
- 搜索插件：`features.includes('fileReveal')` 才传第四参。
- 不删 Explorer 搜索，不改内置审查，不改 tab id。  
- v1 **不加** `expandPanel` / 强制展开侧栏的 API。

---

## 7. 设置

Search tab 齿轮 `pluginToggles`：

| key | 默认 | 说明 |
|---|---|---|
| `quickOpenKey` | `Mod+K` | 空字符串 = 关闭 |
| `contentSearchKey` | `Mod+Shift+F` | 空字符串 = 关闭 |
| `indexFileLimit` | 20000 | 钳制 1000–100000 |
| `rgHitLimit` | 10000 | 钳制 100–50000 |
| `defaultInclude` | `''` | 默认包含 glob |
| `defaultExclude` | `''` | 默认排除 glob |

无法解析的快捷键字符串回退默认，设置里提示，不崩页。

---

## 8. 错误处理

- 无 cwd / 不可读：空态或内联错误。
- 索引不完整：palette 底部提示。
- rg 超时 / 截断：已有结果 + 底部提示。
- 非法正则：不启动，查询栏下错误。
- 无 sidebar / 无 `fileReveal`：降级，apply 不抛未捕获异常。
- 快捷键被浏览器吃掉：设置文案说明可改键。

---

## 9. 测试

- fuzzy：`FooBar` 对 `fb` 命中 basename；`src/a` 才中路径；`node_modules` 不在索引夹具里。
- ignore：内置 skip 目录与根 `.gitignore` 条目不进索引。
- rg 参数：默认带 `--fixed-strings`；正则开则无；取消会杀进程（可用 fake child 测）。
- 无 sidebar：client apply 不炸。
- 有 / 无 `fileReveal`：分别传 / 不传 reveal。
- sidebar：`openFile` 第四参写入 reveal bus，编辑器能取到该行。

---

## 10. 明确不做

- 替换 / 全项目替换。
- 把搜索做进 `DSH-better-sidebar` 源码（除第 6 节 API）。
- 删除 Explorer 文件名搜索或内置审查。
- 与 `dsh-local-history` 共享监视器或存储。
- 嵌套 `.gitignore`、多根工作区、符号搜索、Search Editor。
- 二进制内容搜索高亮。

---

## 11. 验收

- `Mod+K` 模糊打开工作区文件。
- Search tab 能对字面量 / 大小写 / 整词 / 正则出分组结果。
- 点命中行：新 sidebar 跳到该行；旧 sidebar 只打开文件、不崩。
- 未安装 sidebar 时插件加载不崩。
- Explorer 原搜索与内置审查行为不变。
