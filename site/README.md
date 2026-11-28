# site/ — the Pipsy landing page

A static, dependency-free landing page: browse and search the collection,
filter by category, copy SVG/HTML/Rust/JS snippets and download individual
SVGs. It consumes the **same canonical sources** as every other distribution —
`crates/pipsy/illustrations/` and the generated `catalog.json` — via
`scripts/build-site.mjs` (never hand-copied).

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
