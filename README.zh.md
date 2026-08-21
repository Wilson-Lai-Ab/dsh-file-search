# dsh-file-search

DeepSeek Harness Web GUI 的 Quick Open（`Mod+K`）和 ripgrep 内容搜索浮层（`Mod+Shift+F`）。

依赖 **dsh-better-sidebar**。内容命中跳行需要侧栏带 `fileReveal`；旧版侧栏仍会打开文件、不会崩。

## 安装

```bash
dsh plugin --profile web add file:/absolute/path/to/dsh-file-search
```

或使用打包的 tarball。重启或硬刷新 Web GUI。

## 使用

- **Quick Open**：`Mod+K`。按文件名模糊。空查询显示本会话最近打开（`sessionStorage`，最多 20 条）。
- **内容搜索**：`Mod+Shift+F`。和 Quick Open 一样的居中浮层。字面量 / 大小写 / 整词 / 正则，包含与排除 glob。点击命中打开文件（有 `fileReveal` 时跳到该行）。
- 快捷键可在隐藏 Search tab 的齿轮里改或清空（空字符串 = 关闭）。

侧栏 Explorer 原有文件名搜索不变。本插件不做替换。
