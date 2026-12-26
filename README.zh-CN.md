# tree-sitter-lin

面向 [**Lin**](https://github.com/linlang-dev/lin) 编程语言的 [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) 语法定义与编辑器查询文件（`highlights`、`folds`、`indents`、`locals`、`tags`）。

[English](README.md) | 简体中文

## 当前状态

- 已通过自举 Lin 编译器（`compiler/`）、`core/` 与 `std/` 全部真实 `.lin` 源码文件的解析验证（**100%**），零 `ERROR`/`MISSING` 节点（可通过 `npm run check:lin-corpus -- ../lin` 对当前 `lin/` 检出版本复验）。
- 回归语料覆盖普通、插值、字节与多行字符串中的类注释内容（`//`、`/*`、`///`），以及字符串外的真实注释。
- 完整覆盖 Lin 0.16+ 语法：泛型（`[T]`、`Array[U8, 8]`）、`where` 约束（`&`）、`?T` / `T ! E`、`match` / `select`、`if let` / `for let` / `for k, v in`、`.{ ... }` 匿名结构体、`.(...)` 元组解构、箭头与尾随闭包、字符串插值（`"${expr}"`）、原始与字节字面量、`@Attr` / `@file:Attr`、`unsafe`、`fixed`、`defer`、`spawn` 与内联 `asm { ... }`。

## 本地开发

```bash
npm ci
npx tree-sitter generate
npx tree-sitter test
# 使用本地 lin/ 检出验证 compiler、core、std：
npm run check:lin-corpus -- ../lin
```

## 编辑器接入

- **Neovim（`nvim-treesitter`）**：登记 `https://github.com/lin-community/tree-sitter-lin` 并引入 `queries/*.scm`。
- **Zed / Helix**：在语言扩展或 `languages.toml` 中引用本仓库，并搭配内置 `lin lsp` 使用。

## 开源协议

本项目基于 [Apache License 2.0](LICENSE) 开源。
