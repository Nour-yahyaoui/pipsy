// pipsy/react — a tiny React component for inline Pipsy illustrations.
// Hand-written template, copied into packages/pipsy by scripts/generate.py.
// React is a peer dependency; this module has no build step and no other deps.
import { createElement } from "react";
import { get } from "./dist/index.js";

function apply(svg, { size, label, animate }) {
  let markup = svg;
  if (!animate) {
    markup = markup.replace("<svg ", '<svg data-pipsy-static="true" ');
  }
  if (label) {
    markup = markup.replace(
      "<svg ",
      `<svg role="img" aria-label="${String(label).replaceAll('"', "&quot;")}" `,
    );
    markup = markup.replace(/aria-hidden="true" /, "");
  }
  if (size !== undefined) {
    if (/(?:^|\s)width="/.test(markup)) {
      markup = markup.replace(/width="[^"]*"/, `width="${size}"`).replace(/height="[^"]*"/, `height="${size}"`);
    } else {
      markup = markup.replace("<svg ", `<svg width="${size}" height="${size}" `);
    }
  }
  return markup;
}

/**
 * Render an illustration inline so its CSS theming and dark mode apply.
 *
 * @param {{ name: string, size?: number | string, label?: string,
 *          animate?: boolean, className?: string }} props
 * @returns {import("react").ReactElement | null}
 */
export function Pipsy(props) {
  const { name, size, label, animate = true, className } = props;
  const svg = get(name);
  if (svg === undefined) return null;
  return createElement("span", {
    className,
    dangerouslySetInnerHTML: { __html: apply(svg, { size, label, animate }) },
  });
}
