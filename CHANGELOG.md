# Changelog

All notable changes to Pipsy are documented here. This project follows
semantic versioning.

## Unreleased

### Added

- Cargo workspace with the `pipsy` crate shell: zero dependencies, `no_std`,
  `forbid(unsafe_code)`, compile-time `Illustration` type, `get()` lookup,
  `ALL`/`NAMES` registries, typed `art` accessors with `_art` keyword suffix,
  and per-category feature flags (`full` default) that trim embedded SVG bytes.
- `STYLE.md` v1, written before any artwork: the look, the CSS-custom-property
  palette, canvas and stroke rules, cuteness rules, SVG file rules, category
  taxonomy, theming strategy and the per-illustration checklist.
- `scripts/generate.py`: strict STYLE-aware SVG validation and deterministic
  generation of every distribution from the crate sources, with a `--check`
  mode, managed-file pruning and no timestamps.
- `packages/pipsy` npm package, fully generated: ESM + CommonJS + TypeScript
  declarations, flat SVG copies, `catalog.json`, `pipsy.css` palette custom
  properties and per-illustration modules.
- Dual MIT / Apache-2.0 licensing (`LICENSE-MIT`, `LICENSE-APACHE`), release
  process documentation and empty-registry test suites (Python + JS).
