// pipsy/react — CommonJS build of the Pipsy component.
'use strict';
const { createElement } = require('react');
const { get } = require('./dist/index.cjs');

function apply(svg, options) {
  let markup = svg;
  if (!options.animate) {
    markup = markup.replace('<svg ', '<svg data-pipsy-static="true" ');
  }
  if (options.label) {
    markup = markup.replace(
      '<svg ',
      `<svg role="img" aria-label="${String(options.label).replace(/"/g, '&quot;')}" `,
    );
    markup = markup.replace(/aria-hidden="true" /, '');
  }
  if (options.size !== undefined) {
    if (/(?:^|\s)width="/.test(markup)) {
      markup = markup.replace(/width="[^"]*"/, `width="${options.size}"`).replace(/height="[^"]*"/, `height="${options.size}"`);
    } else {
      markup = markup.replace('<svg ', `<svg width="${options.size}" height="${options.size}" `);
    }
  }
  return markup;
}

function Pipsy(props) {
  const { name, size, label, animate = true, className } = props || {};
  const svg = get(name);
  if (svg === undefined) return null;
  return createElement('span', {
    className,
    dangerouslySetInnerHTML: { __html: apply(svg, { size, label, animate }) },
  });
}

exports.Pipsy = Pipsy;
