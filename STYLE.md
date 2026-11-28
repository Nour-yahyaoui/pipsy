# Pipsy STYLE.md — how every illustration must look

This document governs **all** Pipsy artwork: crate SVGs, npm package, site and
READMEs. `scripts/generate.py` enforces the machine-checkable rules (§8), so a
drawing that violates this document does not pass validation. Write the style
first, draw second, and never ship an illustration that contradicts a rule here.

Status: **v1**, written before the first illustration exists. Expect additive
revisions (new categories, themable classes); breaking changes require a
CHANGELOG entry under **Changed**.

**Extension — the Math Pack.** The `math` category follows this style guide
*plus* its own addendum, [MATH-PACK.md](MATH-PACK.md): CSS-variable theming and
dark mode live inside the SVG (`<style>`), math symbols are monoline glyph
paths (no fonts, no `<text>`), canvases are 400×300 or 200×200, and animation
is transform/opacity only with a reduced-motion frame. `scripts/generate.py`
runs a math-specific validation mode for that category.

---

## 1. Purpose and audience

Pipsy is a library of **large, friendly 2D SVG illustrations** — big scenes and
characters for web apps: empty states, onboarding, auth pages, 404s,
celebrations. It is the "big art" sibling of `actix-icons` (small interface
glyphs). Pipsy drawings must read as cute, calm and rounded at 200–600 px, and
must survive both light and dark UI backgrounds without a baked-in background
rectangle.

## 2. The look

- **Rounded everything.** Curves over corners; circles over sharp ellipses.
  No acute spikes; no photorealism; no textures, noise or patterns.
- **Soft flat colors.** Each shape is one flat fill from the palette (§3).
- **Friendly proportions.** Big heads, big eyes, short rounded limbs, chunky
  silhouettes. A character's head is at least 35 % of its total height.
- **Ink strokes.** Every outline uses the dark ink color with rounded caps and
  joins (§5). Strokes are decorative ink lines, not technical blueprints.
- **No gradients** in v1. The only permitted exception is a *very subtle*
  two-stop soft shadow, only if this document is revised to allow it per
  illustration — until then, shade with flat colors and low-opacity ink (§7).
- Faces carry the emotion. Eyes are simple ink dots/ovals with a small white
  highlight; mouths are single rounded strokes; blushes are flat palette
  circles at low opacity.

## 3. Palette

The default palette is exposed to consumers as **CSS custom properties**
(shipped as `pipsy.css` in the npm package). SVG files embed the same values as
literal hex fills (§9 explains why and how theming works).

| Custom property       | Default   | Role                                                        |
| --------------------- | --------- | ----------------------------------------------------------- |
| `--pipsy-primary`     | `#FF8A5B` | coral — the dominant brand color                            |
| `--pipsy-accent`      | `#FFC857` | sunny yellow — highlights, stars, sparks                    |
| `--pipsy-secondary`   | `#6C8CFF` | periwinkle — cool contrast color                            |
| `--pipsy-mint`        | `#7DD8B0` | mint — fresh accents, plants, success                       |
| `--pipsy-ink`         | `#2F2E41` | dark ink — all strokes, eyes, small dark details            |
| `--pipsy-cream`       | `#FFF6E9` | cream — soft scene backgrounds, skin and paper tones        |
| `--pipsy-white`       | `#FFFFFF` | white — eyes, teeth, highlights, clean shapes               |

Usage guidance (not a strict ratio, but the intended feel):

- **Primary** leads: it should be the first color the eye finds, roughly 40–60 %
  of colored area.
- **Accent**, **secondary** and **mint** share the rest, roughly in that order
  of frequency; never use secondary and mint at equal weight side by side
  without ink or white separating them.
- **Ink** is for strokes, eyes and tiny details — never a large fill area.
- **Cream** is for soft backdrops *inside* the artwork (clouds, paper, skin).
  Do not add a full-canvas background rectangle: illustrations must compose on
  the consumer's page. If a scene needs grounding, use a cream blob or ground
  ellipse, not a square.
- Colors outside this table are rejected by validation. Ink at 8–15 % opacity
  is the only permitted "extra color" (soft shadows, §7).

## 4. Canvas and geometry

- One canvas for v1: `viewBox="0 0 512 512"`, with `width="512" height="512"`.
- Keep all meaningful artwork inside a **24-unit safe margin** (coordinates
  24…488) so no stroke is clipped by rounding.
- Design on an implied grid; align repeated elements (bubbles, confetti, waves)
  to consistent spacing.
- The illustration should sit **optically centered**; grounding elements
  (shadows, ground ellipses) may extend wider than the subject.
- Draw the subject so it reads at 128 px and still looks composed at 600 px.

## 5. Strokes and ink

- Stroke color is always `--pipsy-ink` (`#2F2E41`) or `none`.
- **Width: 4–6 viewBox units, default 5.** The user-facing rule is "2–3 px
  rounded-cap strokes": on the 512-unit canvas rendered at the 256 px reference
  size, 4–6 units render as 2–3 px. Use 5 for the main silhouette, 4 for fine
  interior detail, 6 for heavy outer contours on large characters.
- `stroke-linecap="round"` and `stroke-linejoin="round"` on every stroked
  element (inheritance through `<g>` counts).
- Strokes outline shapes and add detail (eyelids, seams, motion lines); never
  fill large areas with ink.

## 6. Characters and cuteness rules

- Big head (≥ 35 % of height), body compact, limbs short and tube-shaped with
  round hands/feet.
- Eyes: ink ovals or dots plus a small white highlight; the gap between the
  eyes is roughly 1–3 eye-widths, and eyes sit slightly above the face center.
- Mouths: one rounded-cap stroke (smile, small open ellipse with cream/ink).
- Expressions come from eyebrows, eye shape and mouth curve — keep them simple.
- Antennae, ear tufts, tails and hair blobs are welcome; keep silhouette
  chunky, not spiky.

## 7. Fills and shading

- One flat fill per shape, straight from §3.
- Shading is flat: a darker feel is achieved with low-opacity ink overlay
  shapes (`fill="#2F2E41" opacity="0.10"`–`0.15`) or low-opacity white for
  sheen. No other "colors" may be invented via opacity stacking of two palette
  colors over each other beyond simple white/ink overlays.
- Ground shadows: a single soft ellipse of ink at 8–12 % opacity, or cream.
- No blur filters, no masks, no gradients (§2). Clip paths are allowed for
  composition.

## 8. SVG file rules (enforced by `scripts/generate.py`)

- One file per illustration at `crates/pipsy/illustrations/<name>.svg`.
- **Name**: kebab-case, `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`, singular noun or
  short scene phrase (`rocket`, `empty-inbox`, `sunrise-cat`). Rust accessors
  are snake_case; Rust keywords get an `_art` suffix (`box_art`).
- UTF-8, no BOM, no tabs, no `\r`, exactly one trailing newline; pretty
  multi-line markup is fine (it is the source of truth, byte-copied into the
  npm package and embedded verbatim into Rust via `include_str!`).
- Root element:
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">`
  with no other attributes, except optionally `stroke-linecap="round"` and
  `stroke-linejoin="round"` as file-wide inherited ink defaults (recommended;
  every stroked shape then inherits them).
- Allowed elements: `svg`, `g`, `defs`, `clipPath`, `path`, `circle`,
  `ellipse`, `rect`, `line`, `polyline`, `polygon`, `use`.
- Forbidden: `<text>`, `<image>`, `<script>`, `<style>`, gradients, filters,
  masks, `class`, `style` attributes, `var(`, external references (`http`,
  data URIs), embedded rasters, editor metadata (Inkscape/Figma/ Sketch
  namespaces and attributes).
- Every `fill`/`stroke` hex must be a §3 palette hex, written exactly as in the
  table (uppercase). `fill="none"` is allowed; `stroke="none"` cancels an
  inherited stroke.
- All `url(#…)` references and `<use href="#…">` must resolve to ids defined in
  the same file; ids must be unique.
- Geometry numbers must be finite; path data must parse as valid SVG path
  grammar (the validator walks commands and arities like actix-icons does).

## 9. Theming

- v1 SVGs use **literal palette hexes** so they work everywhere: `<img>` tags,
  CSS backgrounds, Rust strings, offline contexts, image pipelines.
- The npm package ships `pipsy.css` defining the §3 custom properties, so
  consumers can theme *their own UI* around Pipsy consistently.
- A future revision may add a "themable" distribution (CSS classes instead of
  literal hexes). That is a generator option, not hand-edited art; it will be
  documented here and in the npm README when it lands.

## 10. Categories

The initial taxonomy (also the crate's feature flags, §11):

| id              | label          | contains                                            |
| --------------- | -------------- | --------------------------------------------------- |
| `characters`    | Characters     | mascots, people, friendly creatures                 |
| `scenes`        | Scenes         | empty states, 404, onboarding, auth art             |
| `objects`       | Objects        | single friendly objects                             |
| `nature`        | Nature         | weather, plants, landscapes                         |
| `celebrations`  | Celebrations   | parties, trophies, confetti                         |
| `communication` | Communication  | mail, chat bubbles, notifications                   |

- Every illustration lists one or more categories; the **first** is the
  primary category and drives the crate's feature gate.
- Suggest new categories via a STYLE.md proposal (a CHANGELOG entry plus this
  table plus `metadata/collection.json`), not ad-hoc strings.

## 11. Distributions and feature flags

- Rust crate `pipsy`: zero dependencies, `no_std`, `forbid(unsafe_code)`;
  compile-time `include_str!` embedding; typed accessors (`art::…`), `get()`,
  `ALL`, `NAMES`. Category features (`characters`, `scenes`, `objects`,
  `nature`, `celebrations`, `communication`, plus `full` = all, enabled by
  default) trim embedded bytes; gating follows the primary category.
- npm package `pipsy`: ESM + CommonJS + TypeScript declarations, flat SVG
  files, `catalog.json`, `pipsy.css`, zero runtime dependencies. Everything in
  `packages/pipsy/` is **generated** from the crate sources by
  `scripts/generate.py` — no manual copies, ever.
- The landing page (`site/`) consumes the same canonical SVGs.

## 12. Adding an illustration — checklist

1. Read this document end to end.
2. Draw the SVG following §2–§8; save it as
   `crates/pipsy/illustrations/<name>.svg`.
3. Register it in `metadata/collection.json` (name, title, categories, tags),
   keeping the list sorted by name.
4. Run `npm run generate` — validation runs automatically.
5. Run `npm test` (Python + JS suites) and, where a Rust toolchain exists,
   `cargo fmt --all -- --check && cargo clippy --workspace -- -D warnings &&
   cargo test --workspace`.
6. Commit exactly once: `feat: add <name> illustration` (art, metadata and
   regenerated outputs together).

## 13. Provenance of the defaults

- Specified by Nour: rounded shapes, soft flat colors, big heads/big eyes,
  2–3 px rounded-cap ink strokes, no photorealism, no gradients except very
  subtle ones, coral `#FF8A5B`, sunny yellow `#FFC857`, periwinkle `#6C8CFF`,
  CSS custom property palette.
- Completed during the skeleton phase (to make the system whole): mint
  `#7DD8B0`, ink `#2F2E41`, cream `#FFF6E9`, white `#FFFFFF`, the 512-unit
  canvas, the 4–6 unit stroke mapping of "2–3 px", the category taxonomy and
  the literal-hex theming strategy. Each is easy to change while the library
  is young — propose edits in this file first.
