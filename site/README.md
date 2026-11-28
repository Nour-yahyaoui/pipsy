# site/ — the Pipsy landing page

A static landing page: browse and search the collection, filter by category,
copy SVG/HTML/Rust/Python/JS snippets and download individual SVGs. Interface
glyphs (theme toggle, search, copy, download, GitHub) are powered by
[`actix-icons`](https://github.com/Nour-yahyaoui/actix-icons) (`npm`, copied to
`assets/actix-icons.min.js`), while the collection consumes the **same canonical
sources** as every other distribution — `crates/pipsy/illustrations/` and the
generated `catalog.json` — via `scripts/build-site.mjs` (never hand-copied).

## Build and serve

```sh
npm run generate   # validate artwork and refresh the catalog
npm run build:site # build site/dist from site/src + canonical assets
npm run dev        # serve site/dist on 0.0.0.0:3000 (PORT to change)
```

The server (`scripts/serve.mjs`) has no dependencies, serves only same-origin
relative assets, and falls back to the landing page for unknown paths.

## Deploy

`vercel.json` builds with `npm run build:site` and publishes `site/dist` to any
static host. No backend, no environment variables.
