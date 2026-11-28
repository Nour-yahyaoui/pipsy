// Shared CSS conventions and SVG assembly for math-pack builders.
export function baseCss(prefix, { extra = '' } = {}) {
  return (
    `.${prefix}{--_ink:var(--pipsy-ink,#3B2F4A);--_soft:var(--pipsy-soft,#FFF4E6)}` +
    `@media (prefers-color-scheme:dark){.${prefix}{--_ink:var(--pipsy-ink-dark,#F3E9FF);--_soft:var(--pipsy-soft-dark,#2A2238)}}` +
    `.${prefix}__bg{fill:var(--_soft)}` +
    `.${prefix}__axis{fill:none;stroke:var(--_ink);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__grid{fill:none;stroke:var(--_ink);opacity:0.12;stroke-width:2;stroke-linecap:round}` +
    `.${prefix}__guide{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:2.5;stroke-dasharray:6 7;stroke-linecap:round}` +
    `.${prefix}__curve{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:4.5;stroke-linecap:round}` +
    `.${prefix}__curve2{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:4;stroke-linecap:round}` +
    `.${prefix}__area{fill:var(--pipsy-primary,#FF8A5B);fill-opacity:0.25;stroke:none}` +
    `.${prefix}__dot{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3}` +
    `.${prefix}__closed{fill:var(--pipsy-primary,#FF8A5B);stroke:var(--_ink);stroke-width:3}` +
    `.${prefix}__open{fill:var(--_soft);stroke:var(--pipsy-primary,#FF8A5B);stroke-width:4}` +
    `.${prefix}__mint{fill:var(--pipsy-mint,#7DD8B0);stroke:var(--_ink);stroke-width:3}` +
    `.${prefix}__ink{fill:none;stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__shape{fill:var(--pipsy-primary,#FF8A5B);stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__shape2{fill:var(--pipsy-secondary,#6C8CFF);stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__shape3{fill:var(--pipsy-mint,#7DD8B0);stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__shape4{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__paper{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__skin{fill:var(--pipsy-skin-3,#C98E68);stroke:var(--_ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}` +
    `.${prefix}__hair{fill:var(--_ink);stroke:none}` +
    extra
  );
}

export function mathSvg({ name, viewbox, title, css, body }) {
  const inner = body.replace(/<\/svg>\s*$/, '');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewbox}" class="${name}" role="img" aria-labelledby="${name}__t">\n` +
    `<title id="${name}__t">${title}</title>\n` +
    `<style>\n${css.trim()}\n</style>\n` +
    inner.replace(/\n+$/, '\n') +
    `</svg>\n`
  );
}
