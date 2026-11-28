// Math-pack glyph loader — mirrors crates/pipsy/src/math/glyphs.rs.
// Single source of truth for geometry: src/math/glyphs.table (shared file).
import { readFileSync } from 'node:fs';

const TABLE_PATH = new URL('../../crates/pipsy/src/math/glyphs.table', import.meta.url);
const TABLE = readFileSync(TABLE_PATH, 'utf8');

const CACHE = new Map();

/** Strokes of one glyph: array of path data strings in the 0..100 unit box. */
export function strokes(c) {
  if (!CACHE.size) {
    for (const line of TABLE.split('\n')) {
      if (line.startsWith('#') || !line.trim()) continue;
      const index = line.indexOf('|');
      if (index !== 1) continue; // char column must be exactly one char
      CACHE.set(line[0], line.slice(2).split('|'));
    }
  }
  return CACHE.get(c);
}

function fmt(value) {
  const rounded = Math.round(value * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.005) return String(Math.round(rounded));
  return rounded.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
}

export const STROKE_UNITS = 16;

/**
 * One glyph as a <g> translated to (x, y) top-left and scaled to `size`.
 * Byte-identical to pipsy::math::glyphs::glyph for the same arguments.
 */
export function glyph(c, x, y, size) {
  const spec = strokes(c);
  if (!spec) return '';
  const scale = size / 100;
  let out =
    `<g transform="translate(${fmt(x)},${fmt(y)}) scale(${fmt(scale)})" fill="none"` +
    ` stroke-width="${fmt(STROKE_UNITS / scale)}" stroke-linecap="round" stroke-linejoin="round">`;
  for (const d of spec) out += `<path d="${d}"/>`;
  return out + '</g>';
}

/** Lay out a short glyph run left to right with a one-box advance. */
export function glyphsRun(text, x, y, size) {
  let out = '';
  let cursor = x;
  for (const c of text) {
    const rendered = glyph(c, cursor, y, size);
    if (rendered) out += rendered;
    cursor += size;
  }
  return out;
}

export function hasGlyph(c) {
  return Boolean(strokes(c));
}
