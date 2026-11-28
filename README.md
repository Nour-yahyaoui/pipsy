# Pipsy

**Big, friendly illustrations for web apps.**

Pipsy is a library of large, cute, colorful 2D SVG illustrations — scenes,
characters and objects for empty states, onboarding, auth pages and
celebrations — published as a Rust crate (`pipsy`) and an npm package
(`pipsy`), plus a landing page. It is the "big scenes and characters" sibling
of [actix-icons](https://github.com/Nour-yahyaoui/actix-icons), the 2,144-icon
interface glyph library, and mirrors its conventions: canonical kebab-case
names, compile-time Rust embedding, generated JavaScript distributions and
deterministic validation tooling.

> **Status: under active development.** STYLE.md is locked in and the build
> pipeline exists; illustrations are being drawn one commit at a time. Nothing
> is published to npm or crates.io yet — see RELEASE.md for the plan.

## What's included

- **STYLE.md first**: every illustration follows one strict style guide —
  rounded shapes, soft flat colors, big heads and big eyes, 2–3 px rounded-cap
  ink strokes, no gradients or photorealism.
- **A CSS custom property palette**: `--pipsy-primary` coral, `--pipsy-accent`
  sunny yellow, `--pipsy-secondary` periwinkle, `--pipsy-mint`, `--pipsy-ink`,
  `--pipsy-cream`, `--pipsy-white`, shipped as `pipsy.css`.
- **`pipsy` Rust crate**: zero dependencies, `no_std`, `forbid(unsafe_code)`,
  compile-time embedded SVGs, typed `art::` accessors, `get()` lookup,
  category feature flags to trim embedded bytes.
- **`pipsy` npm package**: ESM + CommonJS + TypeScript declarations, flat SVG
  files, `catalog.json`, `pipsy.css`, per-illustration modules, zero runtime
  dependencies — fully generated from the Rust crate sources.
- **A landing page** (`site/`) showcasing the collection.
- **Deterministic tooling**: one `scripts/generate.py` validates all SVGs
  against STYLE.md and regenerates every distribution; `--check` catches drift;
  no timestamps, no network, no third-party Python modules.

## Repository layout

```
crates/pipsy/          the published Rust crate (canonical SVGs + src)
packages/pipsy/        the npm package (generated — never edit by hand)
site/                  the landing page
art/                   notes, drafts and style studies (not shipped)
metadata/              collection metadata (hand-maintained) + generated index
scripts/generate.py    the single generator/validator
STYLE.md               the style guide — read before drawing anything
```

## Development

Requirements: **Node 20+**, npm, **Python 3.10+**. The Rust steps additionally
need **Rust 1.70+** with rustfmt/clippy; consumers of the published crate do
not need Node or Python.

```sh
npm run generate   # validate all SVGs and regenerate every distribution
npm run validate   # --check mode: fail if any generated output drifted
npm test           # Python validator tests + JS distribution tests
cargo test --workspace   # where a Rust toolchain is installed
```

## Usage (planned)

Once the first illustrations land, the APIs will mirror actix-icons:

```rust
use pipsy::{get, art};

let rocket = art::rocket();           // typed accessor
let any = get("empty-inbox");         // kebab-case lookup -> Option<Illustration>
println!("{}", rocket);               // raw SVG markup
```

```html
<script type="module">
  import { create } from 'pipsy';
  create(); // renders every <i data-pipsy="rocket"></i> on the page
</script>
```

Full guides arrive with the first release.

## License

Dual-licensed under MIT or Apache-2.0 — take your pick
(`LICENSE-MIT`, `LICENSE-APACHE`). All artwork is original.
