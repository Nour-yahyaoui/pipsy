// QA renderer for math-pack art: applies the inline CSS as presentation
// attributes (resvg has no CSS-var support), resolves var() fallbacks, strips
// <style>, then rasterizes. Dev-only; nothing here is shipped.
// Usage: node scripts/math/qa-render.mjs out.png [--dark] [--size N] file.svg [more.svg]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Resvg } = require('/tmp/render/node_modules/@resvg/resvg-js');

const args = process.argv.slice(2);
const out = args[0];
const dark = args.includes('--dark');
const reducedMotion = args.includes('--reduced');
const sizeIndex = args.indexOf('--size');
const size = sizeIndex >= 0 ? Number(args[sizeIndex + 1]) : 460;
const skip = new Set(['--dark', '--reduced', '--size']);
if (sizeIndex >= 0) skip.add(args[sizeIndex + 1]);
const files = args.slice(1).filter((a) => !skip.has(a));

const VAR = (css) => css.replace(/var\(--[a-zA-Z0-9_-]+,\s*(#[0-9A-Fa-f]{3,8})\)/g, '$1');

function blockOf(css, header) {
  const at = css.indexOf(header);
  if (at < 0) return '';
  const start = css.indexOf('{', at);
  let depth = 0;
  for (let i = start; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(start + 1, i);
    }
  }
  return '';
}

function stripBlocks(css, header) {
  const at = css.indexOf(header);
  if (at < 0) return css;
  // Cut from the start of the enclosing at-rule (@media/@keyframes), not just
  // the header, so no residue glues onto the following selector.
  const atRule = css.lastIndexOf('@', at);
  const start = css.indexOf('{', at);
  let depth = 0;
  for (let i = start; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(0, atRule) + css.slice(i + 1);
    }
  }
  return css;
}

function flatten(svg) {
  const styleMatch = svg.match(/<style>([\s\S]*?)<\/style>/);
  if (!styleMatch) return svg;
  let css = styleMatch[1];
  const reduced = blockOf(css, 'prefers-reduced-motion');
  css = stripBlocks(css, 'prefers-reduced-motion');
  const darkBlock = blockOf(css, 'prefers-color-scheme:dark');
  css = stripBlocks(css, 'prefers-color-scheme:dark');
  while (/@keyframes/.test(css)) css = stripBlocks(css, '@keyframes');
  const rules = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push([m[1].trim(), m[2].trim()]);
  }
  if (dark) {
    for (const m of (darkBlock || '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      rules.push([m[1].trim(), m[2].trim()]);
    }
  }
  if (reducedMotion) {
    for (const m of (reduced || '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      rules.push([m[1].trim(), m[2].trim()]);
    }
  }
  void reducedMotion;

  // Custom property map in rule order (later wins).
  const vars = new Map();
  for (const [, decls] of rules) {
    for (const d of decls.split(';')) {
      const [prop, ...rest] = d.split(':');
      if (prop.trim().startsWith('--')) vars.set(prop.trim(), rest.join(':').trim());
    }
  }

  const substitute = (value) =>
    VAR(value).replace(/var\((--[a-zA-Z0-9_-]+)\)/g, (full, name) => {
      const stored = vars.get(name);
      return stored !== undefined ? substitute(stored) : full;
    });

  let markup = svg.replace(/<style>[\s\S]*?<\/style>/, '');
  if (reducedMotion) {
    // Drop the static data attribute declarations so reduced rules win cleanly.
    markup = markup.replace(/ data-pipsy-static="true"/g, '');
  }
  for (const [selector, declsRaw] of rules) {
    if (!selector.startsWith('.') || selector.includes(' ')) continue;
    const className = selector.slice(1);
    const decls = declsRaw
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [prop, ...rest] = d.split(':');
        return [prop.trim(), substitute(rest.join(':').trim())];
      })
      .filter(([prop]) => !prop.startsWith('--') && prop !== 'animation')
      // resvg parses SVG transform attributes (no CSS units): strip `px`/`deg`.
      .map(([prop, value]) => [
        prop,
        prop === 'transform' ? value.replace(/([\d.+-]+)px/g, '$1').replace(/deg/g, '') : value,
      ]);
    if (!decls.length) continue;
    const tagPattern = new RegExp(`<([a-zA-Z]+)((?:[^>"]|"[^"]*")*?)class="([^"]*)\\b${className}\\b([^"]*)"((?:[^>"]|"[^"]*")*?)(/?)>`, 'g');
    markup = markup.replace(tagPattern, (full, tag, before, clsBefore, clsAfter, after, selfClose) => {
      if (tag === 'style') return full;
      let attributes = before + after;
      for (const [prop, value] of decls) {
        const attrPattern = new RegExp(`(?:^|\\s)${prop}="[^"]*"`, 'g');
        attributes = attributes.replace(attrPattern, '');
        attributes += ` ${prop}="${value.replaceAll('"', '&quot;')}"`;
      }
      return `<${tag}${attributes} class="${clsBefore}${className}${clsAfter}"${selfClose ? ' /' : ''}>`;
    });
  }
  return markup;
}

export { flatten, VAR };

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  main();
}

function main() {
  const tiles = [];
  for (const file of files) {
    const raw = readFileSync(file, 'utf8');
    const svg = file.endsWith('.rs') ? raw.match(/r#"(.*?)"#;/s)?.[1] : raw;
    if (!svg || !svg.includes('<svg')) throw new Error(`no SVG in ${file}`);
    tiles.push({ name: file.split('/').pop().replace(/\.(svg|rs)$/, ''), svg: flatten(svg) });
  }

  if (tiles.length === 1) {
    const r = new Resvg(tiles[0].svg, { background: dark ? '#2A2238' : '#FFF4E6', fitTo: { mode: 'width', value: size } });
    writeFileSync(out, r.render().asPng());
  } else {
    // Contact sheet: one labelled tile per illustration.
    const cell = 320;
    const cols = Math.min(4, tiles.length);
    const rows = Math.ceil(tiles.length / cols);
    const parts = tiles.map(
      (t, i) =>
        `<g transform="translate(${(i % cols) * cell + 10},${Math.floor(i / cols) * cell + 10})"><rect width="300" height="300" rx="16" fill="#FFF4E6" stroke="#3B2F4A"/><g transform="translate(10,10)">${t.svg.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" ', '<svg width="280" height="210" ').replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ', '<svg width="280" height="280" ')}</g></g>`,
    );
    const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell + 10}" height="${rows * cell + 10}" viewBox="0 0 ${cols * cell + 10} ${rows * cell + 10}">${parts.join('')}</svg>`;
    const r = new Resvg(sheet, { background: '#FFFFFF', fitTo: { mode: 'width', value: Math.min(1400, cols * cell + 10) } });
    writeFileSync(out, r.render().asPng());
  }
  console.log('rendered', out, `(${tiles.length} tile(s), ${dark ? 'dark' : 'light'})`);
}
