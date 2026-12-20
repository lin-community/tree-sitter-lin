# tree-sitter-lin

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar and editor queries (`highlights`, `folds`, `indents`, `locals`, `tags`) for the [**Lin**](https://github.com/linlang-dev/lin) programming language.

English | [简体中文](README.zh-CN.md)

## Status

- Verified against **100%** of the `.lin` source files in the self-hosted Lin compiler (`compiler/`), `core/`, and `std/` with zero `ERROR`/`MISSING` nodes (re-run `npm run check:lin-corpus -- ../lin` against the current `lin/` checkout).
- Regression corpus covers comment-like tokens (`//`, `/*`, `///`) inside normal, interpolated, byte, and multiline strings, plus real comments outside strings.
- Supports Lin 0.16+ syntax: generics (`[T]`, `Array[U8, 8]`), `where` bounds (`&`), `?T` / `T ! E`, `match` / `select`, `if let` / `for let` / `for k, v in`, `.{ ... }` anonymous structs, `.(...)` tuple destructuring, arrow & trailing lambdas, string interpolation (`"${expr}"`), raw & byte literals, `@Attr` / `@file:Attr`, `unsafe`, `fixed`, `defer`, `spawn`, and inline `asm { ... }`.

## Development

```bash
npm ci
npx tree-sitter generate
npx tree-sitter test
# Validate against a local lin/ checkout (compiler, core, std):
npm run check:lin-corpus -- ../lin
```

## Editor Integration

- **Neovim (`nvim-treesitter`)**: Register `https://github.com/lin-community/tree-sitter-lin` and copy `queries/*.scm`.
- **Zed / Helix**: Point your language extension or `languages.toml` to this repository and pair it with `lin lsp`.

## License

Licensed under the [Apache License 2.0](LICENSE).
