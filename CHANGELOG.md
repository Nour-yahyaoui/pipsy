# Changelog

All notable changes to Pipsy are documented here. This project follows
semantic versioning.

## 0.1.1 - 2026-11-28

### Fixed

- npm: the `@nour-yahyaouii/pipsy` 0.1.0 tarball shipped without the
  generated `dist/` directory (the `rm -rf dist` cleanup intended for
  the Python package ran inside `packages/pipsy`), so the ESM and
  CommonJS entry points, the TypeScript declarations and the browser
  global were missing. The 42 flat SVG copies, `catalog.json` and
  `pipsy.css` were intact in 0.1.0. 0.1.1 restores the full 98-file
  package.

### Changed

- npm distribution is scoped as `@nour-yahyaouii/pipsy`; the registry
  rejects the unscoped `pipsy` name under its typosquat policy (E403).

## 0.1.0 - 2026-11-28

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
  declarations, a browser global (`dist/global.js`), flat SVG copies,
  `catalog.json`, `pipsy.css` palette custom properties and per-illustration
  modules.
- The starter collection: twelve illustrations across all six categories —
  `cat-nap`, `cloud-rain`, `empty-inbox`, `love-letter`, `not-found`,
  `party-popper`, `pip`, `potted-plant`, `rocket`, `server-down`, `sunrise`,
  `trophy` — each validated against STYLE.md and visually reviewed at 512 px
  and 256 px.
- The `ghost` alias for `not-found`; aliases resolve in every distribution
  (Rust `get`/accessors, JavaScript `get`, TypeScript name union).
- The static landing page (`site/`): hero, palette showcase, searchable and
  category-filtered gallery with copy-SVG/HTML/Rust/JS actions, usage snippets,
  dark mode — built by `scripts/build-site.mjs` from canonical sources, served
  dependency-free by `scripts/serve.mjs` on `0.0.0.0`, deployable to Vercel via
  `vercel.json`, and covered by build/smoke tests.
- DOM test suite (jsdom) covering `create()`, `element()`, the browser global
  and per-illustration modules; drift-detection tests for the npm SVG copies.
- `packages/pipsy-py` PyPI package (`pipsy-py` -> `import pipsy`): zero runtime
  dependencies, PEP 561 `py.typed` annotations, generated `pipsy.art` typed
  accessors (with `_art` Python keyword suffix), `SafeSvg` HTML-safe rendering
  (`__html__` + strict attribute escaping), `pipsy.flask.Pipsy` Flask/Jinja2
  extension (template globals + static Blueprint), and `pipsy.django` Django
  app (`{% load pipsy %}` template tags + `staticfiles` discovery).
- Dual MIT / Apache-2.0 licensing (`LICENSE-MIT`, `LICENSE-APACHE`), release
  process documentation and empty-registry test suites (Python + JS).
