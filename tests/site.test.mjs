import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'site', 'dist');

// The landing page dist is a build artifact; build it deterministically first.
test('site builds deterministically from canonical sources', () => {
  execFileSync('node', ['scripts/build-site.mjs'], { cwd: root, encoding: 'utf8' });
  assert.ok(existsSync(path.join(dist, 'index.html')));
});

test('dist catalog matches the generated npm catalog byte for byte', () => {
  const canonical = readFileSync(path.join(root, 'packages', 'pipsy', 'catalog.json'));
  const built = readFileSync(path.join(dist, 'assets', 'catalog.json'));
  assert.ok(canonical.equals(built), 'site catalog drifted from the generator output');
});

test('every asset referenced by the landing page exists', () => {
  const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)]
    .map((match) => match[1])
    .filter((ref) => !/^(https?:)?\/\//.test(ref));
  assert.ok(refs.length >= 3, 'expected several local asset references');
  for (const ref of refs) {
    assert.ok(existsSync(path.join(dist, ref)), `missing asset: ${ref}`);
  }
});

test('every catalog illustration has an SVG in dist', () => {
  const catalog = JSON.parse(readFileSync(path.join(dist, 'assets', 'catalog.json'), 'utf8'));
  const files = new Set(readdirSync(path.join(dist, 'assets', 'illustrations')));
  for (const item of catalog.illustrations) {
    assert.ok(files.has(`${item.name}.svg`), `missing ${item.name}.svg`);
  }
});

test('site scripts parse', () => {
  for (const file of ['app.js']) {
    execFileSync('node', ['--check', path.join(dist, file)], { cwd: root });
  }
  for (const file of ['build-site.mjs', 'serve.mjs']) {
    execFileSync('node', ['--check', path.join(root, 'scripts', file)], { cwd: root });
  }
});

test('landing page uses actix-icons instead of hardcoded emoji/arrow glyphs', async () => {
  assert.ok(existsSync(path.join(dist, 'assets', 'actix-icons.min.js')));
  assert.ok(existsSync(path.join(dist, 'assets', 'actix-icons-THIRD_PARTY_NOTICES.md')));

  const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
  const appJs = readFileSync(path.join(dist, 'app.js'), 'utf8');

  for (const hardcoded of ['🌙', '☀️', '↓ SVG']) {
    assert.ok(!html.includes(hardcoded), `hardcoded icon ${hardcoded} still in index.html`);
    assert.ok(!appJs.includes(hardcoded), `hardcoded icon ${hardcoded} still in app.js`);
  }

  const actixIcons = await import('actix-icons');
  const iconRefs = new Set([
    ...[...html.matchAll(/data-icon="([a-z0-9-]+)"/g)].map((m) => m[1]),
    ...[...appJs.matchAll(/data-icon="([a-z0-9-]+)"/g)].map((m) => m[1]),
    'sun',
    'moon',
  ]);
  assert.ok(iconRefs.size >= 6, 'expected actix-icons placeholders across landing page');
  for (const iconName of iconRefs) {
    assert.ok(actixIcons.get(iconName), `unknown actix-icons name: ${iconName}`);
  }

  const dom = new JSDOM(html, { url: 'https://example.com/' });
  const replaced = actixIcons.create({
    root: dom.window.document,
    document: dom.window.document,
  });
  assert.ok(replaced >= 8, `expected static data-icon elements to render, got ${replaced}`);
  assert.equal(dom.window.document.querySelectorAll('i[data-icon]').length, 0);
});
