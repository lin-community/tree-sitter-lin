# tree-sitter-lin

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar and editor queries (`highlights`, `folds`, `indents`, `locals`, `tags`) for the [**Lin**](https://github.com/linlang-dev/lin) programming language.

English | [简体中文](README.zh-CN.md)

## Status

- Verified against **100% (161 / 161)** of the self-hosted Lin compiler (`compiler/`), `core/`, and `std/` `.lin` source files with zero parse errors.
- Supports Lin 0.14.0 syntax: generics (`[T]`, `Array[U8, 8]`), `where` bounds (`&`), `?T` / `T ! E`, `match` / `select`, `if let` / `for let` / `for k, v in`, `.{ ... }` anonymous structs, `.(...)` tuple destructuring, arrow & trailing lambdas, string interpolation (`"${expr}"`), raw & byte literals, `@Attr` / `@file:Attr`, `unsafe`, `fixed`, `defer`, `spawn`, and inline `asm { ... }`.

## Development

```bash
npm install
npx tree-sitter generate
npx tree-sitter test
```

## Editor Integration

- **Neovim (`nvim-treesitter`)**: Register `https://github.com/lin-community/tree-sitter-lin` and copy `queries/*.scm`.
- **Zed / Helix**: Point your language extension or `languages.toml` to this repository and pair it with `lin lsp`.

## License

Licensed under the [Apache License 2.0](LICENSE).
