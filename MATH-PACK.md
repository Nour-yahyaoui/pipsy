# dmath.md — Pipsy Math Pack (30 illustrations for efhm-math)

Goal: 30 big, friendly, colorful SVG illustrations for math lessons, built inside the
**Pipsy** library (Rust crate `pipsy` + npm `pipsy`), category `math`, cargo feature `math`.

Build order: `src/math/glyphs.rs` + shared graph helpers; item 08 (reference) exactly as
given; calculus (08–14), algebra (15–19), geometry/trig (20–24), data (25–27);
characters (01–07, reusing `src/mascot` helpers); study/platform states (28–30).
One brief = one `.rs` file = one commit (`feat(math): add <name>`). No push, no publish.

## Rules for this pack (on top of STYLE.md)

- **No `<text>` and no fonts.** Every math symbol is a vector path from the glyph helper.
- **No language inside the art.** Captions and labels are provided by the app (i18n). Graphs
  keep the standard left-to-right orientation.
- **Graph conventions (same in every illustration)**
  - Axes: ink, 2.5px, rounded caps, small open arrowheads.
  - Grid: ink at 12% opacity.
  - Main curve: `--pipsy-primary`, 4–4.5px. Second curve: `--pipsy-secondary`.
  - Moving or highlighted point: `--pipsy-accent` fill with 3px ink stroke.
  - Guides and asymptotes: `--pipsy-secondary`, dashed `6 7`.
  - Filled areas: flat `--pipsy-primary` at 25% opacity.
  - Open point (excluded): soft fill with colored stroke. Closed point: solid fill.
- **Mathematical correctness.** Curves/shapes are computed and embedded; unit tests check
  key points (for example sin(π/2) = 1 lands on the right pixel row).
- **Animation.** Only `transform` and `opacity` (plus `stroke-dashoffset`). No `d` morphing,
  no SMIL, no JavaScript. Loops of 3–6 s. Every animated file has a
  `prefers-reduced-motion` block showing a **static frame that still tells the story**.
- **Dark mode.** Internal variables `--_ink`/`--_soft` default from `--pipsy-ink` and
  `--pipsy-soft`, switching to `--pipsy-ink-dark`/`--pipsy-soft-dark` under
  `prefers-color-scheme: dark`. Standalone fallbacks: ink `#3B2F4A`, soft `#FFF4E6`,
  ink-dark `#F3E9FF`, soft-dark `#2A2238` (when `pipsy.css` is loaded its values win).
- **People.** Use `--pipsy-skin-1..5` (defaults `#F7D1B4 #E8B48C #C98E68 #9C6748 #6E4630`).
  Hair style options and an optional headscarf variant. No real people, logos or brands.
- **Class and id prefix = registry name** (for example `math-limit-approach__curve`).
- **Budgets.** Static ≤ 8 KB, animated ≤ 12 KB (minified). Canvas as stated per item.
- **Registry entry** for each: `name`, `category: math`, `tags`, `animated`, `viewbox`.

## Item 08 reference conventions (verbatim source of `math-limit-approach`)

The reference SVG in the original brief is embedded as the `SVG` const of
`crates/pipsy/src/math/limit_approach.rs` exactly as written; every other math
illustration copies its conventions: prefixing, internal dark-mode variables,
transform-only animation, reduced-motion frame, soft rounded background card.

## Backlog (not in this pack)

fractions/pie charts, matrices, logic and proofs (QED), "try again" state, hint bubble,
streak flame, logarithm and exponential growth, conics, 3D solids, tangent to a circle.

## Using it in efhm-math

```ts
import { mathLimitApproach } from "pipsy";          // raw SVG string
import { Pipsy } from "pipsy/react";

<Pipsy name="math-limit-approach" size={320} animate />
```

Theme with CSS variables on any parent (`--pipsy-primary`, `--pipsy-accent`, ...). Keep
captions and labels in the app's i18n layer, not in the SVG. Inline the SVG (not `<img>`)
when you want theming and dark mode to apply.
