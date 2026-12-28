# tree-sitter-lin

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammars and editor queries for the [**Lin**](https://github.com/linlang-dev/lin) programming language (`.lin`) and Lin Spec sidecar contract files (`.lins`).

English | [简体中文](README.zh-CN.md)

## Grammars

| Grammar | Path | Scope | File Types | Queries |
| --- | --- | --- | --- | --- |
| `lin` | `.` (repo root) | `source.lin` | `.lin` | `queries/{highlights,folds,indents,locals,tags}.scm` |
| `lins` | `grammars/lins` | `source.lins` | `.lins` | `grammars/lins/queries/{highlights,brackets,indents,outline}.scm` |

## Status

- Verified against **100%** of the `.lin` source files in the self-hosted Lin compiler (`compiler/`), `core/`, and `std/` across Lin `0.21.0` and `0.22.0` (`0.22.0-beta.2` + upstream `main`) with zero `ERROR`/`MISSING` nodes (re-run `npm run check:lin-corpus -- ../lin` against your local `lin/` checkout).
- Covers Lin `0.16`–`0.22` syntax: generics (`[T]`, `Array[U8, 8]`), `where` bounds (`&`), `?T` / `T ! E`, `match` / `select` (including block-style select arms), `if let` / `for let` / `for k, v in`, `.{ ... }` anonymous structs, `.(...)` tuple destructuring, arrow lambdas (`(a, b) => expr`, `x => expr`, `=> expr`), generic trailing lambdas (`pool.With[T] { st => ... }`), multiline leading-dot method continuations, backtick-escaped identifiers (`` `type` ``), string interpolation (`"${expr}"`), multi-hash raw & byte literals (up to 4 `#`), `@Attr` / `@file:Attr` / `@audit.NoAlloc`, `unsafe`, `fixed`, `defer`, `spawn`, `recover`, and inline `asm { ... }`.
- Dedicated `.lins` (`grammars/lins`) grammar covers the full official Lin Spec contract language: `spec module . | foo.bar`, `import`, `policy { forbid/allow unsafe/alloc/blocking/fs/net/process/threads/gc, call("..."), import("...") }`, `enum`, `struct`, `trait`, `invariant Type { ... }`, `gen Type(seed) => ...`, `[pub|internal] fun Name|Type.Method[T](...) -> Ret [where ...] { policy; instantiate; domain; requires; ensures(r); examples }`, `old(...)`, and `machine Name for Type { init; state; initial:; terminal:; actions { ... } }`.

## Development

```bash
npm ci

# Root Lin (.lin) grammar
npx tree-sitter generate
npx tree-sitter test
# Validate against a local lin/ checkout (compiler, core, std):
npm run check:lin-corpus -- ../lin

# Lin Spec (.lins) grammar
(cd grammars/lins && ../../node_modules/.bin/tree-sitter generate && ../../node_modules/.bin/tree-sitter test)
```

## Editor Integration

- **Neovim (`nvim-treesitter`)**: Register `https://github.com/lin-community/tree-sitter-lin` (`queries/*.scm` for `.lin`; `location = "grammars/lins"` and `grammars/lins/queries/*.scm` for `.lins`).
- **Zed / Helix**: Point your language extension or `languages.toml` to this repository (with `path = "grammars/lins"` for `.lins`) and pair it with `lin lsp`.

## License

Licensed under the [Apache License 2.0](LICENSE).
