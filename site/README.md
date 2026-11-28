# site/ — the Pipsy landing page

A static, dependency-free landing page that showcases the collection: browse
by category, preview sizes, copy SVG/HTML/Rust/JS snippets. It consumes the
same canonical SVGs from `crates/pipsy/illustrations/` (via the generator) and
serves them same-origin, so it works offline and behind any static host.

Planned for the site phase, after the first illustrations exist (there is
nothing to show before then). It will ship with a `vercel.json` for automatic
deploys, mirroring actix-icons' website conventions: bind to `0.0.0.0`, accept
preview hosts, no backend, no environment variables.
