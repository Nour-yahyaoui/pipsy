import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = path.join(root, 'packages', 'pipsy');
const crate = path.join(root, 'crates', 'pipsy');

test('ESM registry exposes a consistent API', async () => {
  const mod = await import(path.join(pkg, 'dist', 'index.js'));
  const manifest = JSON.parse(readFileSync(path.join(pkg, 'package.json'), 'utf8'));

  assert.equal(mod.version, manifest.version);
  assert.ok(Array.isArray(mod.names));
  assert.equal(new Set(mod.names).size, mod.names.length);
  assert.deepEqual([...mod.names].sort(), [...mod.names]);
  assert.equal(typeof mod.get, 'function');
  assert.equal(mod.get(''), undefined);
  assert.equal(mod.get('not-an-illustration'), undefined);
  assert.equal(typeof mod.element, 'function');
  assert.equal(typeof mod.create, 'function');

  // Every registry entry must be a complete, self-contained canvas matching
  // its catalog declaration (512 for the classic pack, 400×300/200×200 for math).
  const catalog = JSON.parse(readFileSync(path.join(pkg, 'catalog.json'), 'utf8'));
  const viewboxes = new Map(catalog.illustrations.map((entry) => [entry.name, entry.viewbox || '0 0 512 512']));
  for (const name of mod.names) {
    const svg = mod.get(name);
    assert.ok(svg.includes(`viewBox="${viewboxes.get(name)}"`), `${name} misses its canvas`);
    assert.ok(svg.trim().endsWith('</svg>'), `${name} is truncated`);
  }

  // SSR-safe DOM helpers.
  assert.equal(mod.element('not-an-illustration'), null);
  assert.equal(mod.create(), 0);
});

test('CommonJS build matches the ESM build', async () => {
  const esm = await import(path.join(pkg, 'dist', 'index.js'));
  const cjs = (await import(path.join(pkg, 'dist', 'index.cjs'))).default;
  assert.deepEqual([...cjs.names], [...esm.names]);
  assert.equal(cjs.version, esm.version);
  for (const name of esm.names) {
    assert.equal(cjs.get(name), esm.get(name));
  }
});

test('npm SVG copies match the crate sources byte for byte', () => {
  const sources = readdirSync(path.join(crate, 'illustrations')).filter((f) => f.endsWith('.svg'));
  for (const file of sources) {
    const source = readFileSync(path.join(crate, 'illustrations', file));
    const copy = readFileSync(path.join(pkg, 'illustrations', file));
    assert.ok(source.equals(copy), `${file} drifted between crate and npm package`);
  }
});

test('catalog and metadata index agree with the registry', async () => {
  const mod = await import(path.join(pkg, 'dist', 'index.js'));
  const catalog = JSON.parse(readFileSync(path.join(pkg, 'catalog.json'), 'utf8'));
  const index = JSON.parse(readFileSync(path.join(root, 'metadata', 'index.json'), 'utf8'));

  assert.equal(catalog.version, mod.version);
  assert.equal(catalog.illustrations.length, mod.names.length);
  assert.equal(index.count, mod.names.length);
  for (const entry of catalog.illustrations) {
    assert.ok(mod.names.includes(entry.name), `${entry.name} missing from registry`);
    assert.ok(entry.categories.length >= 1, `${entry.name} needs a primary category`);
  }
});
