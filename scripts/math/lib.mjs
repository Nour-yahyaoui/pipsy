// Math-pack drawing helpers — mirrors crates/pipsy/src/math/graph.rs and
// crates/pipsy/src/mascot/mod.rs (geometry constants pinned by its tests).
import { glyph, glyphsRun } from './glyphs.mjs';

const PRIMARY = 'var(--pipsy-primary,#FF8A5B)';
const ACCENT = 'var(--pipsy-accent,#FFC857)';
const SECONDARY = 'var(--pipsy-secondary,#6C8CFF)';
const MINT = 'var(--pipsy-mint,#7DD8B0)';
const INK = 'var(--pipsy-ink,#3B2F4A)';
const SOFT = 'var(--_soft,#FFF4E6)';

// Number formatting: one decimal, integers without a decimal point.
export function num(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function num2(value) {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, '');
}

/** Axis pair with open arrowheads; identical to pipsy::math::graph::axes. */
export function axes(left, bottom, right, top) {
  return (
    `M${num(left)} ${num(bottom)}H${num(right)}` +
    `M${num(right - 8)} ${num(bottom - 6)}L${num(right)} ${num(bottom)}L${num(right - 8)} ${num(bottom + 6)}` +
    `M${num(left)} ${num(bottom)}V${num(top)}` +
    `M${num(left - 6)} ${num(top + 8)}L${num(left)} ${num(top)}L${num(left + 6)} ${num(top + 8)}`
  );
}

/** Dashed guide segment (class supplies the 6 7 pattern). */
export function guide(x1, y1, x2, y2) {
  return `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;
}

/** Sample a function into a smooth polyline (round caps hide the joints). */
export function curve(f, x0, x1, samples) {
  let out = '';
  for (let i = 0; i < samples; i += 1) {
    const t = i / (samples - 1);
    const x = x0 + (x1 - x0) * t;
    out += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(f(x))}`;
  }
  return out;
}

// ------------------------------------------------------------- mascot parts
// Geometry mirrors crates/pipsy/src/mascot/mod.rs (pinned by its tests).

export const MASCOT = {
  BODY_RX: 148, BODY_RY: 158, EYE_DX: 34, EYE_DY: 28, EYE_R: 14,
  HIGHLIGHT_DX: -5, HIGHLIGHT_DY: -6, HIGHLIGHT_R: 4.5,
  BLUSH_DX: 72, BLUSH_DY: 2, BLUSH_R: 14,
  ANTENNA_LINE: 32, ANTENNA_BALL_R: 16,
  ARM_RX: 30, ARM_RY: 50,
  FOOT_DX: 46, FOOT_DY: 160, FOOT_RX: 32, FOOT_RY: 17,
};

function num2fmt(value) {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
}

export function mascotBody(cx, cy, s, w) {
  return `<ellipse cx="${num2fmt(cx)}" cy="${num2fmt(cy)}" rx="${num2fmt(148 * s)}" ry="${num2fmt(158 * s)}" fill="${PRIMARY}" stroke="${INK}" stroke-width="${num2fmt(w)}"/>`;
}

export function mascotAntenna(cx, cy, s, w) {
  const top = cy - 158 * s;
  const tip = top - 32 * s;
  const ball = top - 32 * s - 2 * s - 16 * s;
  return (
    `<path d="M${num2fmt(cx)} ${num2fmt(top)}L${num2fmt(cx)} ${num2fmt(tip)}" fill="none" stroke="${INK}" stroke-width="${num2fmt(w)}"/>` +
    `<circle cx="${num2fmt(cx)}" cy="${num2fmt(ball)}" r="${num2fmt(16 * s)}" fill="${ACCENT}" stroke="${INK}" stroke-width="${num2fmt(w)}"/>`
  );
}

export function mascotEyes(cx, cy, s, dx = 0, dy = 0) {
  let out = '';
  for (const sign of [-1, 1]) {
    const ex = cx + sign * 34 * s + dx * s;
    const ey = cy - 28 * s + dy * s;
    out += `<circle cx="${num2fmt(ex)}" cy="${num2fmt(ey)}" r="${num2fmt(14 * s)}" fill="${INK}" stroke="none"/>`;
    out += `<circle cx="${num2fmt(ex - 5 * s)}" cy="${num2fmt(ey - 6 * s)}" r="${num2fmt(4.5 * s)}" fill="var(--pipsy-white,#FFFFFF)" stroke="none"/>`;
  }
  return out;
}

export function mascotSmile(cx, cy, s, w) {
  return `<path d="M${num2fmt(cx - 24 * s)} ${num2fmt(cy + 10 * s)}Q${num2fmt(cx)} ${num2fmt(cy + 34 * s)}${num2fmt(cx + 24 * s)} ${num2fmt(cy + 10 * s)}" fill="none" stroke="${INK}" stroke-width="${num2fmt(w)}"/>`;
}

export function mascotMouthO(cx, cy, s) {
  return `<ellipse cx="${num2fmt(cx)}" cy="${num2fmt(cy + 22 * s)}" rx="${num2fmt(10 * s)}" ry="${num2fmt(12 * s)}" fill="${INK}" stroke="none"/>`;
}

export function mascotBlush(cx, cy, s) {
  let out = '';
  for (const sign of [-1, 1]) {
    out += `<circle cx="${num2fmt(cx + sign * 72 * s)}" cy="${num2fmt(cy + 2 * s)}" r="${num2fmt(14 * s)}" fill="${ACCENT}" opacity="0.45" stroke="none"/>`;
  }
  return out;
}

export function mascotFeet(cx, cy, s, w) {
  let out = '';
  for (const sign of [-1, 1]) {
    out += `<ellipse cx="${num2fmt(cx + sign * 46 * s)}" cy="${num2fmt(cy + 160 * s)}" rx="${num2fmt(32 * s)}" ry="${num2fmt(17 * s)}" fill="${PRIMARY}" stroke="${INK}" stroke-width="${num2fmt(w)}"/>`;
  }
  return out;
}

export function mascotArm(cx, cy, s, w, side, dx, dy, degrees) {
  const sign = side === 'left' ? -1 : 1;
  const ax = cx + sign * dx * s;
  const ay = cy + dy * s;
  return `<ellipse cx="${num2fmt(ax)}" cy="${num2fmt(ay)}" rx="${num2fmt(30 * s)}" ry="${num2fmt(50 * s)}" fill="${PRIMARY}" stroke="${INK}" stroke-width="${num2fmt(w)}" transform="rotate(${num2fmt(sign * degrees)} ${num2fmt(ax)} ${num2fmt(ay)})"/>`;
}

export { glyph, glyphsRun, PRIMARY, ACCENT, SECONDARY, MINT, INK, SOFT };
