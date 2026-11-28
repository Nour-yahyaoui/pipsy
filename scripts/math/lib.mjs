// Math-pack drawing helpers — mirrors crates/pipsy/src/math/graph.rs and
// crates/pipsy/src/mascot/mod.rs (geometry constants pinned by its tests).
import { glyph, glyphsRun } from './glyphs.mjs';
// (mascot classes defined below)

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
// Parts carry CLASS names only — palette/ink colors live in mascotCss()
// because var() is invalid inside presentation attributes.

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

/** CSS for the mascot classes; `w` is the ink stroke width on canvas. */
export function mascotCss(name, w) {
  const ink = 'var(--_ink,var(--pipsy-ink,#3B2F4A))';
  const sw = `stroke-width:${num2fmt(w)}`;
  return (
    `.${name}__mb{fill:var(--pipsy-primary,#FF8A5B);stroke:${ink};${sw};stroke-linecap:round;stroke-linejoin:round}` +
    `.${name}__mball{fill:var(--pipsy-accent,#FFC857);stroke:${ink};${sw};stroke-linejoin:round}` +
    `.${name}__mline{fill:none;stroke:${ink};${sw};stroke-linecap:round}` +
    `.${name}__meye{fill:${ink};stroke:none}` +
    `.${name}__mhl{fill:var(--pipsy-white,#FFFFFF);stroke:none}` +
    `.${name}__msmile{fill:none;stroke:${ink};${sw};stroke-linecap:round}` +
    `.${name}__mmouth{fill:${ink};stroke:none}` +
    `.${name}__mblush{fill:var(--pipsy-accent,#FFC857);opacity:0.45;stroke:none}` +
    `.${name}__mshadow{fill:var(--_ink);opacity:0.12;stroke:none}`
  );
}

export function mascotBody(name, cx, cy, s, w) {
  return `<ellipse class="${name}__mb" cx="${num2fmt(cx)}" cy="${num2fmt(cy)}" rx="${num2fmt(148 * s)}" ry="${num2fmt(158 * s)}" stroke-width="${num2fmt(w)}"/>`;
}

export function mascotAntenna(name, cx, cy, s, w) {
  const top = cy - 158 * s;
  const tip = top - 32 * s;
  const ball = top - 32 * s - 2 * s - 16 * s;
  return (
    `<path class="${name}__mline" d="M${num2fmt(cx)} ${num2fmt(top)}L${num2fmt(cx)} ${num2fmt(tip)}" stroke-width="${num2fmt(w)}"/>` +
    `<circle class="${name}__mball" cx="${num2fmt(cx)}" cy="${num2fmt(ball)}" r="${num2fmt(16 * s)}" stroke-width="${num2fmt(w)}"/>`
  );
}

export function mascotEyes(name, cx, cy, s, dx = 0, dy = 0) {
  let out = '';
  for (const sign of [-1, 1]) {
    const ex = cx + sign * 34 * s + dx * s;
    const ey = cy - 28 * s + dy * s;
    out += `<circle class="${name}__meye" cx="${num2fmt(ex)}" cy="${num2fmt(ey)}" r="${num2fmt(14 * s)}"/>`;
    out += `<circle class="${name}__mhl" cx="${num2fmt(ex - 5 * s)}" cy="${num2fmt(ey - 6 * s)}" r="${num2fmt(4.5 * s)}"/>`;
  }
  return out;
}

export function mascotSmile(name, cx, cy, s, w) {
  return `<path class="${name}__msmile" d="M${num2fmt(cx - 24 * s)} ${num2fmt(cy + 10 * s)}Q${num2fmt(cx)} ${num2fmt(cy + 34 * s)}${num2fmt(cx + 24 * s)} ${num2fmt(cy + 10 * s)}" stroke-width="${num2fmt(w)}"/>`;
}

export function mascotMouthO(name, cx, cy, s) {
  return `<ellipse class="${name}__mmouth" cx="${num2fmt(cx)}" cy="${num2fmt(cy + 22 * s)}" rx="${num2fmt(10 * s)}" ry="${num2fmt(12 * s)}"/>`;
}

export function mascotBlush(name, cx, cy, s) {
  let out = '';
  for (const sign of [-1, 1]) {
    out += `<circle class="${name}__mblush" cx="${num2fmt(cx + sign * 72 * s)}" cy="${num2fmt(cy + 2 * s)}" r="${num2fmt(14 * s)}"/>`;
  }
  return out;
}

export function mascotFeet(name, cx, cy, s, w) {
  let out = '';
  for (const sign of [-1, 1]) {
    out += `<ellipse class="${name}__mb" cx="${num2fmt(cx + sign * 46 * s)}" cy="${num2fmt(cy + 160 * s)}" rx="${num2fmt(32 * s)}" ry="${num2fmt(17 * s)}" stroke-width="${num2fmt(w)}"/>`;
  }
  return out;
}

export function mascotArm(name, cx, cy, s, w, side, dx, dy, degrees) {
  const sign = side === 'left' ? -1 : 1;
  const ax = cx + sign * dx * s;
  const ay = cy + dy * s;
  return `<ellipse class="${name}__mb" cx="${num2fmt(ax)}" cy="${num2fmt(ay)}" rx="${num2fmt(30 * s)}" ry="${num2fmt(50 * s)}" stroke-width="${num2fmt(w)}" transform="rotate(${num2fmt(sign * degrees)} ${num2fmt(ax)} ${num2fmt(ay)})"/>`;
}

export { glyph, glyphsRun, PRIMARY, ACCENT, SECONDARY, MINT, INK, SOFT };
