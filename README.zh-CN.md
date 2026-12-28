# tree-sitter-lin

面向 [**Lin**](https://github.com/linlang-dev/lin) 编程语言（`.lin`）与 Lin Spec 旁路契约文件（`.lins`）的 [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) 语法定义与编辑器查询文件。

[English](README.md) | 简体中文

## 包含的语法

| 语法 | 路径 | Scope | 文件后缀 | 查询文件 |
| --- | --- | --- | --- | --- |
| `lin` | `.`（仓库根目录） | `source.lin` | `.lin` | `queries/{highlights,folds,indents,locals,tags}.scm` |
| `lins` | `grammars/lins` | `source.lins` | `.lins` | `grammars/lins/queries/{highlights,brackets,indents,outline}.scm` |

## 当前状态

- 已通过自举 Lin 编译器（`compiler/`）、`core/` 与 `std/` 在 Lin `0.21.0` 与 `0.22.0`（`0.22.0-beta.2` 及上游 `main`）全部真实 `.lin` 源码文件的解析验证（**100%**），零 `ERROR`/`MISSING` 节点（可通过 `npm run check:lin-corpus -- ../lin` 对本地 `lin/` 检出版本复验）。
- 完整覆盖 Lin `0.16`–`0.22` 语法：泛型（`[T]`、`Array[U8, 8]`）、`where` 约束（`&`）、`?T` / `T ! E`、`match` / `select`（含块式 `select` 分支）、`if let` / `for let` / `for k, v in`、`.{ ... }` 匿名结构体、`.(...)` 元组解构、箭头闭包（`(a, b) => expr`、`x => expr`、`=> expr`）、泛型尾随闭包（`pool.With[T] { st => ... }`）、缩进前导点多行链式续行、反引号转义标识符（`` `type` ``）、字符串插值（`"${expr}"`）、多井号原始与字节字面量（最高 4 `#`）、`@Attr` / `@file:Attr` / `@audit.NoAlloc`、`unsafe`、`fixed`、`defer`、`spawn`、`recover` 与内联 `asm { ... }`。
- 独立 `.lins`（`grammars/lins`）语法完整支持官方 Lin Spec 契约语言：`spec module . | foo.bar`、`import`、`policy { forbid/allow unsafe/alloc/blocking/fs/net/process/threads/gc, call("..."), import("...") }`、`enum`、`struct`、`trait`、`invariant Type { ... }`、`gen Type(seed) => ...`、`[pub|internal] fun Name|Type.Method[T](...) -> Ret [where ...] { policy; instantiate; domain; requires; ensures(r); examples }`、`old(...)` 以及 `machine Name for Type { init; state; initial:; terminal:; actions { ... } }`。

## 本地开发

```bash
npm ci

# 根目录 Lin（.lin）语法
npx tree-sitter generate
npx tree-sitter test
# 使用本地 lin/ 检出验证 compiler、core、std：
npm run check:lin-corpus -- ../lin

# Lin Spec（.lins）语法
(cd grammars/lins && ../../node_modules/.bin/tree-sitter generate && ../../node_modules/.bin/tree-sitter test)
```

## 编辑器接入

- **Neovim（`nvim-treesitter`）**：登记 `https://github.com/lin-community/tree-sitter-lin`（`.lin` 使用 `queries/*.scm`；`.lins` 使用 `location = "grammars/lins"` 与 `grammars/lins/queries/*.scm`）。
- **Zed / Helix**：在语言扩展或 `languages.toml` 中引用本仓库（`.lins` 指定 `path = "grammars/lins"`），并搭配内置 `lin lsp` 使用。

## 开源协议

本项目基于 [Apache License 2.0](LICENSE) 开源。
