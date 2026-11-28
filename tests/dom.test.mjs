import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function withDom(markup) {
  const dom = new JSDOM(`<!doctype html><html><body>${markup}</body></html>`, {
    url: 'https://example.com/',
  });
  globalThis.document = dom.window.document;
  return dom;
}

test('create() renders placeholders and is idempotent', async () => {
  withDom(`
    <i data-pipsy="rocket"></i>
    <i data-pipsy="ghost" aria-label="Lost"></i>
    <i data-pipsy="not-an-illustration"></i>
  `);
  const { create } = await import(path.join(root, 'packages', 'pipsy', 'dist', 'index.js'));

  assert.equal(create(), 2, 'unknown names are skipped, known ones rendered');
  const rendered = document.querySelectorAll('svg[data-pipsy-rendered]');
  assert.equal(rendered.length, 2);
  assert.ok(rendered[0].getAttribute('aria-hidden') === 'true', 'decorative by default');
  assert.equal(rendered[1].getAttribute('role'), 'img');
  assert.equal(rendered[1].getAttribute('aria-label'), 'Lost');
  assert.ok(rendered[0].querySelector('g') !== null || rendered[0].innerHTML.length > 0);

  assert.equal(create(), 0, 'second pass renders nothing new');
  assert.equal(document.querySelectorAll('svg[data-pipsy-rendered]').length, 2);
});

test('element() returns a detached, sized node', async () => {
  withDom('');
  const { element } = await import(path.join(root, 'packages', 'pipsy', 'dist', 'index.js'));

  const small = element('pip', { size: 128 });
  assert.equal(small.getAttribute('width'), '128');
  assert.equal(small.getAttribute('height'), '128');
  assert.equal(small.getAttribute('viewBox'), '0 0 512 512', 'canvas preserved');

  const labeled = element('pip', { label: 'Pip says hi', className: 'hero' });
  assert.equal(labeled.getAttribute('class'), 'hero');
  assert.equal(labeled.getAttribute('aria-label'), 'Pip says hi');

  assert.equal(element('nope'), null);
});

test('browser global exposes the same API', async () => {
  withDom('<i data-pipsy="trophy"></i>');
  await import(path.join(root, 'packages', 'pipsy', 'dist', 'global.js'));

  assert.ok(globalThis.Pipsy, 'Pipsy global is defined');
  assert.equal(typeof globalThis.Pipsy.create, 'function');
  assert.equal(globalThis.Pipsy.create(), 1);
  assert.ok(globalThis.Pipsy.get('trophy').includes('viewBox="0 0 512 512"'));
});

test('per-illustration modules export raw SVG', async () => {
  const mod = await import(path.join(root, 'packages', 'pipsy', 'dist', 'illustrations', 'rocket.js'));
  assert.ok(mod.default.startsWith('<svg'));
  assert.ok(mod.default.includes('viewBox="0 0 512 512"'));
});

test('pipsy.css defines the full palette', () => {
  const css = readFileSync(path.join(root, 'packages', 'pipsy', 'pipsy.css'), 'utf8');
  for (const token of [
    '--pipsy-primary: #FF8A5B',
    '--pipsy-accent: #FFC857',
    '--pipsy-secondary: #6C8CFF',
    '--pipsy-mint: #7DD8B0',
    '--pipsy-ink: #2F2E41',
    '--pipsy-cream: #FFF6E9',
    '--pipsy-white: #FFFFFF',
  ]) {
    assert.ok(css.includes(token), `missing ${token}`);
  }
});
