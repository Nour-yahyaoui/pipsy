# Pipsy

**Big, friendly illustrations for web apps.**

Pipsy is a library of large, cute, colorful 2D SVG illustrations — scenes,
characters and objects for empty states, onboarding, auth pages and
celebrations — published as a Rust crate (`pipsy`), an npm package (`@nour-yahyaouii/pipsy`)
and a PyPI package (`pipsy-py`), plus a landing page. It is the "big scenes and
characters" sibling of [actix-icons](https://github.com/Nour-yahyaoui/actix-icons),
the 2,144-icon interface glyph library, and mirrors its conventions: canonical
kebab-case names, compile-time Rust embedding, generated JavaScript & Python
distributions and deterministic validation tooling.

> **Status: under active development.** STYLE.md is locked in and the build
> pipeline exists; illustrations are being drawn one commit at a time. Nothing
> is published to npm, crates.io or PyPI yet — see RELEASE.md for the plan.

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
- **`pipsy-py` PyPI package**: installs the `pipsy` Python module with zero
  runtime dependencies, typed `pipsy.art` accessors, HTML-safe `SafeSvg`
  rendering (`__html__`), first-class Flask (`pipsy.flask.Pipsy`) and Django
  (`pipsy.django` template tags + `staticfiles`) integrations, and PEP 561
  type annotations.
- **A landing page** (`site/`) showcasing the collection.
- **Deterministic tooling**: one `scripts/generate.py` validates all SVGs
  against STYLE.md and regenerates every distribution; `--check` catches drift;
  no timestamps, no network, no third-party Python modules.

## Repository layout

```
crates/pipsy/          the published Rust crate (canonical SVGs + src)
packages/pipsy/        the npm package (generated — never edit by hand)
packages/pipsy-py/     the PyPI package (`pipsy-py` -> `import pipsy`, Flask + Django)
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
npm install        # installs the dev tools used by the tests
npm run generate   # validate all SVGs and regenerate every distribution
npm run validate   # --check mode: fail if any generated output drifted
npm test           # Python validator tests + JS distribution tests
cargo test --workspace   # where a Rust toolchain is installed
```

## The collection

Twelve illustrations ship in the starter collection, one commit each:

| name | categories | use it for |
| --- | --- | --- |
| `cat-nap` | characters, scenes | rest, pause, do-not-disturb |
| `cloud-rain` | nature, scenes | weather, refresh, release notes |
| `empty-inbox` | scenes, communication | zero messages, empty states |
| `love-letter` | communication, scenes | thanks, feedback, valentines |
| `not-found` | scenes, characters | 404, lost, missing (alias: `ghost`) |
| `party-popper` | celebrations, characters | launches, milestones, confetti |
| `pip` | characters | the mascot; hello, onboarding, empty prompts |
| `potted-plant` | objects, nature | growth, patience, decorations |
| `rocket` | objects, scenes | launches, startups, shipping |
| `server-down` | scenes, objects | maintenance, downtime, errors |
| `sunrise` | nature, scenes | mornings, fresh starts, onboarding |
| `trophy` | celebrations, scenes | achievements, wins, congrats |

## Usage

The Rust API mirrors actix-icons (compile-time embedding; no toolchain
verification was possible in the original dev sandbox — see RELEASE.md):

```rust
use pipsy::{art, get};

let rocket = art::rocket();           // typed accessor
let any = get("empty-inbox");         // kebab-case lookup -> Option<Illustration>
println!("{}", rocket);               // raw SVG markup
```

The JavaScript package covers ESM, CommonJS, a browser global and flat SVGs:

```html
<script type="module">
  import { create } from '@nour-yahyaouii/pipsy';
  create(); // renders every <i data-pipsy="rocket"></i> on the page
</script>
```

```html
<script src="https://cdn.jsdelivr.net/npm/@nour-yahyaouii/pipsy/dist/global.js"></script>
<i data-pipsy="empty-inbox" data-size="320"></i>
<script>Pipsy.create();</script>
```

The Python package (`pip install pipsy-py`, plus optional `[flask]` and
`[django]` extras) works standalone or inside Flask and Django templates:

```python
from pipsy import art, get, render

rocket = art.rocket()                             # typed accessor -> Illustration
scene = get("empty-inbox")                        # kebab-case lookup -> Illustration | None
markup = render("rocket", size=320, label="Ship") # HTML-safe <svg> (SafeSvg)
```

```python
# Flask
from flask import Flask, render_template_string
from pipsy.flask import Pipsy

app = Flask(__name__)
Pipsy(app)  # registers {{ pipsy(...) }}, {{ pipsy_css() }} and static Blueprint
```

```django
{# Django — add "pipsy.django" to INSTALLED_APPS #}
{% load pipsy static %}
{% pipsy_css %}
{% pipsy "empty-inbox" size=320 label="Nothing here" class="mx-auto" %}
<img src="{% static 'pipsy/illustrations/pip.svg' %}" alt="" width="240" height="240">
```

Nothing is published yet — see RELEASE.md for the release checklist.

## License

Dual-licensed under MIT or Apache-2.0 — take your pick
(`LICENSE-MIT`, `LICENSE-APACHE`). All artwork is original.
