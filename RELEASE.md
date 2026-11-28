# Release process

**Pipsy is published** to crates.io (`pipsy`), npm (`@nour-yahyaouii/pipsy`)
and PyPI (`pipsy-py`). This file is the maintainer checklist for releases. Use **Pipsy** for the product name,
**`pipsy`** for crates.io, **`@nour-yahyaouii/pipsy`** for npm (the unscoped
`pipsy` name is rejected by the npm typosquat policy), **`pipsy-py`** for PyPI
(which installs the `pipsy` Python module), `pipsy` for Rust and Python
imports, and `Pipsy` for the browser global and Flask extension. Never put credentials or tokens in the
repository or chat.

## 1. Prepare a release

1. Pick the semantic version. Update, together and in one commit:
   - `crates/pipsy/Cargo.toml` (and `Cargo.lock` if a Rust toolchain is present)
   - `packages/pipsy/package.json`
   - `packages/pipsy-py/pyproject.toml`
   - `metadata/collection.json` (`version`)
   - `CHANGELOG.md` (turn **Unreleased** into the version, keep it honest)
   - the landing page footer/labels if they pin a version
2. Regenerate: `npm run generate`. The generator refuses to run when the
   manifest versions disagree, so fix all sources, never the outputs.
3. Update `crates/pipsy/README.md` and the root `README.md` if the API story
   changed. (`packages/pipsy/README.md` and `packages/pipsy-py/README.md` are
   generated automatically.)

## 2. Validate a clean checkout

Requirements: **Node 20+**, npm, **Python 3.10+**, and **Rust 1.70+** with
rustfmt/clippy. (Note: the throwaway dev sandbox used for early development
had no Rust toolchain — `cargo` steps below can only run where Rust is
installed. Everything else runs without it.)

```sh
npm ci            # installs devDependencies (jsdom for the DOM/site suites)
npm run generate
npm run validate  # generator --check: generated outputs must match the sources
npm test
npm run build:site
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo check --workspace
cargo test --workspace
cargo doc --workspace --no-deps
```

Review `git diff` before publishing: artwork, generated outputs, catalog and
README must all be consistent. Every illustration must pass the STYLE.md
validator (§8) — the generator enforces this.

## 3. Publish npm

Publish the **packages/pipsy** directory, not the private workspace root.

```sh
npm whoami
cd packages/pipsy
npm pack --dry-run   # verify the file list against "files" in package.json
npm publish --access public
```

The package is **scoped** (`@nour-yahyaouii/pipsy`) because the registry
rejects the unscoped `pipsy` name under its typosquat policy (E403, "too
similar to existing packages"). Scoped publishes always need
`--access=public`. If the error ever names a different suggested scope, use
exactly what the registry suggests — it mirrors the logged-in npm account.

## 4. Publish crates.io

```sh
cargo package --list -p pipsy
cargo publish -p pipsy --dry-run
cargo publish -p pipsy
```

`crates/pipsy/Cargo.toml` has an `include` allowlist: only `src/**`,
`illustrations/*.svg`, README, both licenses and the manifest are packaged.

## 5. Publish PyPI (`pipsy-py`)

Publish the **packages/pipsy-py** directory (`pipsy-py` on PyPI, which installs
the `pipsy` Python module with optional `flask` and `django` extras).

Run these commands from the **repository root** (a stray `.venv` created in
the wrong directory is harmless — `.venv/` is gitignored — but delete it).

```sh
# Debian/Ubuntu: ensurepip lives in the venv package; without it
# `python3 -m venv` fails with "ensurepip is not available":
sudo apt install python3-full        # or: python3.13-venv
cd packages/pipsy-py
rm -rf dist build
# PEP 668 distros (Ubuntu ≥ 23.04, Fedora) refuse system-wide pip installs —
# build inside a virtualenv (`.venv/` is already gitignored):
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade build twine
python3 -m build
python3 -m twine check dist/*
# Upload with a PyPI API token: username `__token__`, password = pypi-… token.
python3 -m twine upload dist/*
deactivate
```

Dry-run against TestPyPI first if you like:
`python3 -m twine upload --repository-url https://test.pypi.org/legacy/ dist/*`
(separate token, registered at test.pypi.org).

## 6. Tag and release on GitHub

```sh
git tag vX.Y.Z
git push origin vX.Y.Z
```

Then create the GitHub release from the CHANGELOG section for that version.
Released versions are immutable — never republish; fix forward.
