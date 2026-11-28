# pipsy (Rust crate)

Big, friendly SVG illustrations for web apps, embedded at compile time.

Zero dependencies, `no_std`, `forbid(unsafe_code)`, no allocations. The SVGs
follow [STYLE.md](../../STYLE.md): rounded shapes, soft flat colors, big heads
and big eyes, rounded-cap ink strokes.

> This crate is under active development; the collection grows one
> illustration per commit. See the repository README for status.

```toml
[dependencies]
pipsy = "0.1"
```

```rust
use pipsy::{art, get, Illustration};

let rocket: Illustration = art::rocket();
println!("{}", rocket); // raw SVG markup, no allocation

if let Some(scene) = get("empty-inbox") {
    println!("{}", scene);
}
```

- Names are kebab-case for [`get`](https://docs.rs/pipsy) and snake_case for
  the `art` accessors; Rust keywords get an `_art` suffix (`art::box_art`).
- `Illustration` is `Copy`, implements `Display`/`AsRef<str>`, and exposes
  `svg()`, `name()`, `title()` and `categories()`. `ALL` and `NAMES` enumerate
  the canonical collection (aliases are not counted).
- **Feature flags** mirror the categories (`characters`, `scenes`, `objects`,
  `nature`, `celebrations`, `communication`). All are on by default through
  `full`; disable `default-features` and pick categories to trim embedded SVG
  bytes. Gating follows each illustration's primary (first) category.

Licensed under MIT or Apache-2.0 (see LICENSE-MIT / LICENSE-APACHE).
