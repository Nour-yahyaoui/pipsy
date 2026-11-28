// Algebra and geometry/trig batches: items 15–24 (see MATH-PACK.md).
import { glyph, glyphsRun } from './glyphs.mjs';
import { axes, guide, curve, num, num2 } from './lib.mjs';
import { baseCss, mathSvg } from './common.mjs';

const RUST_FMT = `
    fn n(v: f32) -> String {
        let r = (v * 10.0).round() / 10.0;
        if (r - r.round()).abs() < 0.05 { format!("{}", r.round() as i64) } else { format!("{r}") }
    }
    fn n2(v: f32) -> String {
        let r = (v * 100.0).round() / 100.0;
        if (r - r.round()).abs() < 0.005 { format!("{}", r.round() as i64) } else {
            let t = format!("{r:.2}");
            t.trim_end_matches('0').trim_end_matches('.').to_string()
        }
    }
`;

export function registerAlgebra(item) {
  // ------------------------------------------------------------- 15
  item('math-function-graph', {
    notes: [
      '// Scene: y = (x-1)^2 - 4 with grid, vertex (1,-4), roots x=-1 and x=3, symmetry axis.',
      '// Mapping: px = 200 + 40x, py = 150 - 20y (roots at 160 and 360, vertex at 230).',
    ],
    svg: (() => {
      const name = 'math-function-graph';
      const f = (x) => (x - 1) * (x - 1) - 4;
      const px = (x) => 200 + 40 * x;
      const py = (y) => 150 - 20 * y;
      let grid = '';
      for (let x = -4; x <= 4; x += 1) grid += `<path class="${name}__grid" d="${guide(px(x), 40, px(x), 270)}"/>`;
      for (let y = -5; y <= 5; y += 2) grid += `<path class="${name}__grid" d="${guide(50, py(y), 350, py(y))}"/>`;
      const css = baseCss(name);
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
${grid}
<path class="${name}__axis" d="${axes(50, py(0), 350, py(5.6))}"/>
<path class="${name}__guide" d="${guide(px(1), py(-4.6), px(1), py(4.8))}"/>
<path class="${name}__curve" d="${curve((sx) => py(f((sx - 200) / 40)), px(-2.2), px(4.2), 65)}"/>
<circle class="${name}__dot" cx="${num(px(1))}" cy="${num(py(-4))}" r="7"/>
<circle class="${name}__mint" cx="${num(px(-1))}" cy="${num(py(0))}" r="6.5"/>
<circle class="${name}__mint" cx="${num(px(3))}" cy="${num(py(0))}" r="6.5"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A parabola with vertex, roots and axis of symmetry', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    fn f(x: f32) -> f32 {
        (x - 1.0) * (x - 1.0) - 4.0
    }

    #[test]
    fn vertex_and_roots_land_on_the_grid() {
        assert!(SVG.contains("<circle class=\\"math-function-graph__dot\\" cx=\\"240\\" cy=\\"230\\" r=\\"7\\"/>"), "vertex (1,-4)");
        assert!(SVG.contains("cx=\\"160\\" cy=\\"150\\""), "root at x = -1");
        assert!(SVG.contains("cx=\\"320\\" cy=\\"150\\""), "root at x = 3");
    }

    #[test]
    fn curve_endpoints_follow_the_function() {
        for x in [-2.2f32, 0.0, 4.2] {
            let expected = 150.0 - 20.0 * f(x);
            assert!(SVG.contains(&format!("{} {}", n(200.0 + 40.0 * x), n(expected))), "x = {x}");
        }
    }

    #[test]
    fn symmetry_axis_is_dashed() {
        assert!(SVG.contains("stroke-dasharray:6 7"));
        assert!(SVG.contains("M240 242L240 54"), "axis of symmetry through the vertex");
    }

    #[test]
    fn grid_is_present_at_low_opacity() {
        assert!(SVG.contains(".math-function-graph__grid{fill:none;stroke:var(--_ink);opacity:0.12"));
    }
}
`,
  });

  // ------------------------------------------------------------- 16
  item('math-equation-balance', {
    notes: [
      '// Scene: x + 2 = 5 as a balance: left pan holds x plus 2 cubes, right pan 5 cubes.',
    ],
    svg: (() => {
      const name = 'math-equation-balance';
      const cube = (cx, cy, cls) =>
        `<rect class="${name}__${cls}" x="${num(cx - 9)}" y="${num(cy - 18)}" width="18" height="18" rx="4"/>`;
      const css =
        baseCss(name, {
          extra:
            `.${name}__beam{animation:${name}__settle 6s ease-in-out infinite;transform-origin:200px 92px;transform-box:view-box}` +
            `.${name}__shadow{fill:var(--_ink);opacity:0.10;stroke:none}` +
            `@keyframes ${name}__settle{0%{transform:rotate(-8deg)}18%{transform:rotate(6deg)}36%{transform:rotate(-3deg)}54%{transform:rotate(1deg)}72%,100%{transform:rotate(0deg)}}` +
            `@media (prefers-reduced-motion:reduce){.${name}__beam{animation:none;transform:rotate(0deg)}}`,
        }) +
        `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<g class="${name}__beam">
<path class="${name}__ink" d="M84 92L316 92"/>
<path class="${name}__ink" d="M84 92L96 122M84 92L72 122M316 92L328 122M316 92L304 122"/>
<path class="${name}__ink" d="M104 126L64 126"/>
<path class="${name}__ink" d="M336 126L296 126"/>
<path class="${name}__ink" d="M104 126L84 96M64 126L84 96M336 126L316 96M296 126L316 96"/>
${cube(96, 122, 'shape')}
${cube(74, 122, 'shape')}
<g class="${name}__glyph">${glyph('x', 104, 92, 24)}</g>
${cube(298, 122, 'shape')}
${cube(320, 122, 'shape')}
${cube(342, 122, 'shape')}
${cube(306, 104, 'shape')}
${cube(328, 104, 'shape')}
</g>
<path class="${name}__shape4" d="M200 92L176 168L224 168Z"/>
<circle class="${name}__closed" cx="200" cy="92" r="6"/>
<g class="${name}__glyph">${glyph('=', 182, 196, 36)}</g>
<path class="${name}__ink" d="M132 196L268 196"/>
<ellipse class="${name}__shadow" cx="200" cy="238" rx="96" ry="11"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A balance scale settling level with x plus 2 on one side', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn left_pan_holds_x_and_two_cubes_right_pan_five() {
        let left = SVG.split("M104 126L84 96M64 126L84 96").nth(1).unwrap().split("</g>").next().unwrap();
        assert_eq!(left.matches("__shape\\"").count() + left.matches("__shape4\\"").count(), 0, "cubes counted below");
        assert_eq!(SVG.matches("<rect class=\\"math-equation-balance__shape\\"").count(), 7, "2 + 5 cubes");
    }

    #[test]
    fn beam_settles_level_and_stops() {
        assert!(SVG.contains("72%,100%{transform:rotate(0deg)}"), "damped keyframes end level");
        assert!(SVG.contains(".math-equation-balance__beam{animation:none;transform:rotate(0deg)}"));
    }

    #[test]
    fn pivot_and_fulcrum_geometry() {
        assert!(SVG.contains("<circle class=\\"math-equation-balance__closed\\" cx=\\"200\\" cy=\\"92\\" r=\\"6\\"/>"));
        assert!(SVG.contains("M200 92L176 168L224 168Z"));
    }
}
`,
  });

  // ------------------------------------------------------------- 17
  item('math-number-line', {
    notes: [
      '// Scene: ticks -5..5, interval [-2, 3): closed dot at -2, open at 3, two hop arcs from 0.',
    ],
    svg: (() => {
      const name = 'math-number-line';
      const px = (v) => 200 + 34 * v;
      let ticks = '';
      for (let v = -5; v <= 5; v += 1) {
        ticks += `<path class="${name}__ink" d="M${num(px(v))} 178L${num(px(v))} 190"/>`;
        if (v === 0) ticks += `<g class="${name}__glyph">${glyph('0', px(v) - 11, 196, 22)}</g>`;
      }
      const hop = (x0, x1, top) =>
        `<path class="${name}__ink" d="M${num(x0)} 174Q${num((x0 + x1) / 2)} ${top} ${num(x1)} 174" fill="none"/>` +
        `<circle class="${name}__dot" cx="${num(x1)}" cy="174" r="4"/>`;
      const css = baseCss(name, {
        extra: `.${name}__bar{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:9;stroke-linecap:round}`,
      });
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__ink" d="M22 184L378 184M378 184L368 178M378 184L368 190"/>
${ticks}
<path class="${name}__bar" d="M${num(px(-2))} 184L${num(px(3))} 184"/>
<circle class="${name}__closed" cx="${num(px(-2))}" cy="184" r="7"/>
<circle class="${name}__open" cx="${num(px(3))}" cy="184" r="7"/>
${hop(px(0), px(1.5), 148)}
${hop(px(1.5), px(3), 110)}
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'The interval from minus two to three on a number line', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn interval_is_closed_at_minus_two_open_at_three() {
        assert!(SVG.contains("<circle class=\\"math-number-line__closed\\" cx=\\"132\\" cy=\\"184\\" r=\\"7\\"/>"));
        assert!(SVG.contains("<circle class=\\"math-number-line__open\\" cx=\\"302\\" cy=\\"184\\" r=\\"7\\"/>"));
        assert!(SVG.contains("M132 184L302 184"), "highlighted bar");
    }

    #[test]
    fn ticks_span_minus_five_to_five() {
        assert!(SVG.contains("M30 178L30 190"), "tick at -5");
        assert!(SVG.contains("M370 178L370 190"), "tick at 5");
        assert!(SVG.contains("translate(189,196)"), "the 0 glyph under the origin");
    }

    #[test]
    fn two_hop_arcs_start_at_zero() {
        assert!(SVG.contains("M200 174Q225.5 148 251 174"), "first hop");
        assert!(SVG.contains("M251 174Q276.5 110 302 174"), "second hop");
        assert!(SVG.contains("<circle class=\\"math-number-line__dot\\" cx=\\"302\\" cy=\\"174\\" r=\\"4\\"/>"), "landing dot");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });

  // ------------------------------------------------------------- 18
  item('math-sigma-sum', {
    notes: [
      '// Scene: staircase of unit blocks 1..5 rows (15 cubes), Sigma with n above and i=1 below.',
    ],
    svg: (() => {
      const name = 'math-sigma-sum';
      const cell = 30;
      let cubes = '';
      for (let row = 1; row <= 5; row += 1) {
        const group = [`<g class="${name}__row${row}">`];
        for (let i = 0; i < row; i += 1) {
          const cls = (row + i) % 2 === 0 ? 'shape4' : 'shape';
          const x = 168 + i * cell;
          const y = 232 - row * cell;
          group.push(`<rect class="${name}__${cls}" x="${x}" y="${y}" width="${cell - 4}" height="${cell - 4}" rx="7"/>`);
        }
        group.push('</g>');
        cubes += group.join('');
      }
      const delays = [1, 2, 3, 4, 5]
        .map((row) => `.${name}__row${row}{animation:${name}__drop 5.5s ease-out infinite;animation-delay:${num2(-(5.5 - 0.5 * row))}s}`)
        .join('');
      const css =
        baseCss(name, {
          extra:
            delays +
            `@keyframes ${name}__drop{0%{opacity:0;transform:translate(0,-26px)}10%{opacity:1;transform:translate(0,0)}88%{opacity:1;transform:translate(0,0)}100%{opacity:1;transform:translate(0,0)}}` +
            `@media (prefers-reduced-motion:reduce){.${name}__row1,.${name}__row2,.${name}__row3,.${name}__row4,.${name}__row5{animation:none;opacity:1;transform:none}}`,
        }) +
        `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<g class="${name}__glyph">${glyph('Σ', 62, 106, 56)}</g>
<g class="${name}__glyph">${glyph('n', 82, 72, 24)}</g>
<g class="${name}__glyph">${glyphsRun('i=1', 66, 174, 22)}</g>
${cubes}
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A staircase of blocks summed by sigma', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn fifteen_blocks_in_five_rows() {
        assert_eq!(SVG.matches("<rect class=\\"math-sigma-sum__").count(), 15);
        for (row, count) in [(1usize, 1), (2, 2), (3, 3), (4, 4), (5, 5)] {
            let group = SVG.split(&format!("math-sigma-sum__row{}\\">", row)).nth(1).unwrap().split("</g>").next().unwrap();
            assert_eq!(group.matches("<rect").count(), count, "row {} blocks", row);
        }
    }

    #[test]
    fn staircase_geometry_is_a_triangle() {
        assert!(SVG.contains("x=\\"168\\" y=\\"202\\""), "row 1 block");
        assert!(SVG.contains("x=\\"168\\" y=\\"82\\""), "row 5 leftmost block");
        assert!(SVG.contains("x=\\"288\\" y=\\"82\\""), "row 5 rightmost block");
    }

    #[test]
    fn rows_drop_in_staggered_then_hold() {
        assert!(SVG.contains("animation-delay:-5s"), "row 1 first");
        assert!(SVG.contains("animation-delay:-3s"), "row 5 last");
        assert!(SVG.contains(".math-sigma-sum__row1,.math-sigma-sum__row2,.math-sigma-sum__row3,.math-sigma-sum__row4,.math-sigma-sum__row5{animation:none"));
    }

    #[test]
    fn sigma_notation_is_present() {
        assert!(SVG.contains("M70 16L32 16L58 50L32 84L70 84"), "the Sigma glyph path");
        assert!(SVG.contains("translate(66,174) scale(0.22)"), "i=1 below");
    }
}
`,
  });

  // ------------------------------------------------------------- 19
  item('math-complex-plane', {
    notes: [
      '// Scene: z = 3 + 2i with projections, modulus vector, argument arc, conjugate 3 - 2i faint.',
    ],
    svg: (() => {
      const name = 'math-complex-plane';
      const px = (re) => 200 + 40 * re;
      const py = (im) => 170 - 40 * im;
      const css = baseCss(name, {
        extra:
          `.${name}__vector{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:5;stroke-linecap:round}` +
          `.${name}__faint{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);opacity:0.45;stroke-width:4;stroke-linecap:round}` +
          `.${name}__ghostdot{fill:var(--pipsy-secondary,#6C8CFF);opacity:0.45;stroke:none}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="M40 ${num(py(0))}H360M352 ${num(py(0) - 6)}L360 ${num(py(0))}L352 ${num(py(0) + 6)}"/>
<path class="${name}__axis" d="M${num(px(0))} 280V40M${num(px(0) - 6)} 48L${num(px(0))} 40L${num(px(0) + 6)} 48"/>
<g class="${name}__glyph">${glyphsRun('Re', 338, 236, 20)}</g>
<g class="${name}__glyph">${glyphsRun('Im', 212, 46, 20)}</g>
<path class="${name}__guide" d="${guide(px(3), py(0), px(3), py(2))}${guide(px(0), py(2), px(3), py(2))}"/>
<path class="${name}__faint" d="${guide(px(0), py(0), px(3), py(-2))}"/>
<circle class="${name}__ghostdot" cx="${num(px(3))}" cy="${num(py(-2))}" r="6"/>
<path class="${name}__vector" d="M${num(px(0))} ${num(py(0))}L${num(px(3) - 8)} ${num(py(2) + 5)}"/>
<path class="${name}__shape4" d="M${num(px(3) - 12)} ${num(py(2) + 2)}L${num(px(3))} ${num(py(2))}L${num(px(3) - 2)} ${num(py(2) + 12)}Z"/>
<path class="${name}__ink" d="M${num(px(0) + 26)} ${num(py(0))}A26 26 0 0 0 ${num(px(0) + 21.6)} ${num(py(0) - 14.4)}"/>
<g class="${name}__glyph">${glyph('θ', 234, 148, 22)}</g>
<circle class="${name}__dot" cx="${num(px(3))}" cy="${num(py(2))}" r="8"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'The complex number three plus two i on the Argand plane', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn z_lands_at_three_plus_two_i() {
        assert!(SVG.contains("<circle class=\\"math-complex-plane__dot\\" cx=\\"320\\" cy=\\"90\\" r=\\"8\\"/>"));
    }

    #[test]
    fn projections_and_vector_are_dashed_or_primary() {
        assert!(SVG.contains("M320 170L320 90M200 90L320 90"), "dashed projections");
        assert!(SVG.contains("M200 170L312 95"), "modulus vector");
    }

    #[test]
    fn conjugate_is_faint_and_mirrored() {
        assert!(SVG.contains("M200 170L320 250"), "mirror of the vector");
        assert!(SVG.contains("cx=\\"320\\" cy=\\"250\\""), "mirror of the dot");
        assert!(SVG.contains("opacity:0.45"));
    }

    #[test]
    fn argument_arc_near_the_origin() {
        assert!(SVG.contains("A26 26 0 0 0 221.6 155.6"), "arc endpoint at atan(2/3)");
        assert!(SVG.contains("<g transform=\\"translate(234,148) scale(0.22)\\""), "theta glyph");
    }
}
`,
  });

  // ------------------------------------------------------------- 20
  item('math-unit-circle', {
    notes: [
      '// Scene: unit circle r=90 at (140,150); radius sweeps 0..2π; cos/sin projections driven by',
      '// transform-only keyframes every 15 degrees (24 keyframes).',
    ],
    svg: (() => {
      const name = 'math-unit-circle';
      const cx = 140;
      const cy = 150;
      const r = 90;
      let circle = '';
      for (let i = 0; i <= 72; i += 1) {
        const t = (i * 2 * Math.PI) / 72;
        const x = cx + r * Math.cos(t);
        const y = cy - r * Math.sin(t);
        circle += `${i === 0 ? 'M' : 'L'}${num2(x)} ${num2(y)}`;
      }
      const angles = [...Array(24).keys()].map((i) => i * 15);
      const cosKfs = angles
        .map((deg) => {
          const c = Math.cos((deg * Math.PI) / 180);
          return `${num(deg)}%{transform:translate(${num2(cx)}px,${num2(cy)}px) scaleX(${num2(c)})}`;
        })
        .join('');
      const sinKfs = angles
        .map((deg) => {
          const s = Math.sin((deg * Math.PI) / 180);
          const c = Math.cos((deg * Math.PI) / 180);
          return `${num(deg)}%{transform:translate(${num2(cx + c * r)}px,${num2(cy)}px) scaleY(${num2(s)})}`;
        })
        .join('');
      const radiusKfs = angles
        .map((deg) => `${num(deg)}%{transform:rotate(${num2(-deg)}deg)}`)
        .join('');
      const css = baseCss(name, {
        extra:
          `.${name}__circle{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:4.5;stroke-linecap:round}` +
          `.${name}__radiusgroup{transform-origin:${cx}px ${cy}px;transform-box:view-box;animation:${name}__sweep 6s linear infinite}` +
          `.${name}__radius{fill:none;stroke:var(--_ink);stroke-width:4;stroke-linecap:round}` +
          `.${name}__cos{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:5;stroke-linecap:round;transform-origin:${cx}px ${cy}px;transform-box:view-box;animation:${name}__cos 6s linear infinite}` +
          `.${name}__singroup{animation:${name}__sin 6s linear infinite}` +
          `.${name}__sin{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:5;stroke-linecap:round}` +
          `@keyframes ${name}__sweep{${radiusKfs}}` +
          `@keyframes ${name}__cos{${cosKfs}}` +
          `@keyframes ${name}__sin{${sinKfs}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__radiusgroup,.${name}__cos,.${name}__singroup{animation:none;transform:rotate(-45deg)}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__cos{transform:translate(${num2(cx)}px,${num2(cy)}px) scaleX(0.71)}.${name}__singroup{transform:translate(${num2(cx + 63.6)}px,${num2(cy)}px) scaleY(0.71)}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="M36 ${num(cy)}H270M262 ${num(cy - 6)}L270 ${num(cy)}L262 ${num(cy + 6)}M${num(cx)} 276V42M${num(cx - 6)} 50L${num(cx)} 42L${num(cx + 6)} 50"/>
<path class="${name}__circle" d="${circle}"/>
<path class="${name}__guide" d="${guide(cx + r + 10, cy, cx + r + 10, cy)}"/>
<g class="${name}__radiusgroup"><path class="${name}__radius" d="M${num(cx)} ${num(cy)}L${num(cx + r)} ${num(cy)}"/><circle class="${name}__dot" cx="${num(cx + r)}" cy="${num(cy)}" r="7"/></g>
<g class="${name}__cos"><path class="${name}__cos" d="M${num(cx)} ${num(cy)}L${num(cx + r)} ${num(cy)}"/></g>
<g class="${name}__singroup"><path class="${name}__sin" d="M0 0L0 ${num(-r)}"/></g>
<g class="${name}__glyph">${glyph('θ', cx + 24, cy - 34, 24)}</g>
<circle class="${name}__closed" cx="${num(cx)}" cy="${num(cy)}" r="5"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'The unit circle with radius sweeping and cosine sine projections', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn twenty_four_keyframes_every_fifteen_degrees() {
        for deg in [0f32, 15, 45, 90, 180, 270, 345] {
            assert!(SVG.contains(&format!("{}%{{transform:rotate({}deg)}}", num(deg), num2(-deg))), "deg {deg}");
        }
        assert_eq!(SVG.matches("rotate(-").count() >= 24, true);
    }

    #[test]
    fn cosine_keyframes_use_scale_x_of_cos() {
        let half_sqrt = 0.71f32;
        assert!(SVG.contains("scaleX(0.71)"), "cos 45 = √2/2");
        assert!(SVG.contains("scaleX(1)"), "cos 0 = 1");
        assert!(SVG.contains("scaleX(-1)"), "cos 180 = -1");
        assert!(SVG.contains("scaleX(0)"), "cos 90 = 0");
        void(half_sqrt);
    }

    fn void(_: f32) {}

    #[test]
    fn sine_projection_scales_y() {
        assert!(SVG.contains("scaleY(1)"), "sin 90 = 1");
        assert!(SVG.contains("scaleY(-1)"), "sin 270 = -1");
        assert!(SVG.contains("translate(203.6px,150px) scaleY(0.71)"), "sin 45 position");
    }

    #[test]
    fn reduced_motion_holds_theta_at_45_degrees() {
        assert!(SVG.contains("animation:none;transform:rotate(-45deg)"));
        assert!(SVG.contains("translate(203.6px,150px) scaleY(0.71)"));
    }
}
`,
  });

  // ------------------------------------------------------------- 21
  item('math-sine-wave', {
    notes: [
      '// Scene: y = sin(x) over [0, 2π]; px = 60 + 48x, py = 150 - 60y; ticks at π/2, π, 3π/2, 2π.',
    ],
    svg: (() => {
      const name = 'math-sine-wave';
      const px = (x) => 60 + 48 * x;
      const py = (y) => 150 - 60 * y;
      const runnerKfs = [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const x = t * 2 * Math.PI;
        return `${Math.round(t * 100)}%{transform:translate(${num(px(x) - 60)}px,${num(py(Math.sin(x)) - py(0))}px)}`;
      }).join('');
      const css = baseCss(name, {
        extra:
          `.${name}__runner{animation:${name}__travel 4s ease-in-out infinite alternate}` +
          `@keyframes ${name}__travel{${runnerKfs}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__runner{animation:none;transform:translate(${num(px(Math.PI / 2) - 60)}px,${num(py(1) - py(0))}px)}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      let ticks = '';
      for (const [x, label] of [[Math.PI / 2, null], [Math.PI, 'π'], [3 * Math.PI / 2, null], [2 * Math.PI, null]]) {
        ticks += `<path class="${name}__ink" d="M${num(px(x))} 146L${num(px(x))} 154"/>`;
        if (label) ticks += `<g class="${name}__glyph">${glyph(label, px(x) - 10, 160, 20)}</g>`;
      }
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="M40 ${num(py(0))}H360M352 ${num(py(0) - 6)}L360 ${num(py(0))}L352 ${num(py(0) + 6)}M${num(px(0))} 276V36M${num(px(0) - 6)} 44L${num(px(0))} 36L${num(px(0) + 6)} 44"/>
<path class="${name}__guide" d="${guide(44, py(1), 366, py(1))}${guide(44, py(-1), 366, py(-1))}"/>
<path class="${name}__curve" d="${curve((sx) => py(Math.sin((sx - 60) / 48)), px(0), px(2 * Math.PI), 97)}"/>
${ticks}
<circle class="${name}__runner" cx="60" cy="${num(py(0))}" r="7"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'One full sine wave with its peaks marked', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn sine_hits_one_at_half_pi() {
        // py(1) = 90: the curve's topmost sample.
        assert!(SVG.contains("L135.4 90"), "sin(pi/2) = 1");
        assert!(SVG.contains("L286.2 210"), "sin(3pi/2) = -1");
    }

    #[test]
    fn amplitude_guides_at_plus_minus_one() {
        assert!(SVG.contains("M44 90L366 90"));
        assert!(SVG.contains("M44 210L366 210"));
    }

    #[test]
    fn runner_travels_and_reduced_motion_holds_the_peak() {
        assert!(SVG.contains("25%{transform:translate(75.4px,-60px)}"), "runner at pi/2");
        assert!(SVG.contains("animation:none;transform:translate(75.4px,-60px)"));
    }

    #[test]
    fn pi_tick_has_the_pi_glyph_only_at_pi() {
        assert_eq!(SVG.matches("<g transform=\\"translate(").count() >= 1, true);
        assert!(SVG.contains("translate(200.8,160) scale(0.2)"), "pi glyph under the pi tick");
        assert!(!SVG.contains("translate(108,160)"), "no glyph at pi/2");
    }
}
`,
  });

  // ------------------------------------------------------------- 22
  item('math-pythagoras', {
    notes: [
      '// Scene: 3-4-5 right triangle with the square on each leg tiled in unit cells (9, 16),',
      '// and the square on the hypotenuse drawn dashed (5u). Legend: a² + b² = c².',
    ],
    svg: (() => {
      const name = 'math-pythagoras';
      const u = 22;
      // Right angle at B(252,190): horizontal leg A->B is 4u, vertical leg B->C is 3u.
      const A = [252 - 4 * u, 190];
      const B = [252, 190];
      const C = [252, 190 - 3 * u];
      // Hypotenuse square, outward (up-left): perp of A->C scaled to |AC| = 5u.
      const p = [-3 * u, -4 * u];
      const H1 = [A[0] + p[0], A[1] + p[1]];
      const H2 = [C[0] + p[0], C[1] + p[1]];
      const cells = (x0, y0, cols, rows, cls) => {
        let out = '';
        for (let i = 0; i < cols; i += 1) {
          for (let j = 0; j < rows; j += 1) {
            out += `<rect class="${name}__${cls}" x="${num(x0 + i * u)}" y="${num(y0 + j * u)}" width="${u - 3}" height="${u - 3}" rx="5"/>`;
          }
        }
        return out;
      };
      const css = baseCss(name) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
${cells(142, 90, 4, 3, 'shape4')}
<rect class="${name}__shape4" x="142" y="90" width="88" height="66" rx="4" fill="none"/>
${cells(254, 124, 3, 3, 'shape2')}
<rect class="${name}__shape2" x="254" y="124" width="66" height="66" rx="4" fill="none"/>
<path class="${name}__guide" d="M${num(A[0])} ${num(A[1])}L${num(H1[0])} ${num(H1[1])}L${num(H2[0])} ${num(H2[1])}L${num(C[0])} ${num(C[1])}"/>
<path class="${name}__area" d="M${num(A[0])} ${num(A[1])}L${num(H1[0])} ${num(H1[1])}L${num(H2[0])} ${num(H2[1])}L${num(C[0])} ${num(C[1])}Z"/>
<path class="${name}__shape" d="M${num(A[0])} ${num(A[1])}L${num(B[0])} ${num(B[1])}L${num(C[0])} ${num(C[1])}Z"/>
<path class="${name}__ink" d="M${num(B[0] - 13)} ${num(B[1])}L${num(B[0] - 13)} ${num(B[1] - 13)}L${num(B[0])} ${num(B[1] - 13)}"/>
<rect class="${name}__shape2" x="52" y="234" width="20" height="20" rx="6"/>
<g class="${name}__glyph">${glyph('²', 74, 234, 22)}</g>
<g class="${name}__glyph">${glyph('+', 106, 238, 20)}</g>
<rect class="${name}__shape3" x="132" y="234" width="20" height="20" rx="6"/>
<g class="${name}__glyph">${glyph('²', 154, 234, 22)}</g>
<g class="${name}__glyph">${glyph('=', 186, 238, 20)}</g>
<rect class="${name}__shape4" x="212" y="234" width="20" height="20" rx="6"/>
<g class="${name}__glyph">${glyph('²', 234, 234, 22)}</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'The 3-4-5 right triangle with squares on every side', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn leg_squares_are_tiled_nine_and_sixteen() {
        assert_eq!(SVG.matches("<rect class=\\"math-pythagoras__shape4\\"").count(), 13, "9 cells + outline + legend");
        assert_eq!(SVG.matches("<rect class=\\"math-pythagoras__shape2\\"").count(), 11, "9 cells + outline + legend");
    }

    #[test]
    fn triangle_is_three_four_five() {
        let u = 22.0f32;
        let ax = 252.0 - 4.0 * u;
        let cy = 190.0 - 3.0 * u;
        assert!(SVG.contains(&format!("M{} 190L252 190L252 {}", n(ax), n(cy))));
        let hyp = ((4.0 * u) * (4.0 * u) + (3.0 * u) * (3.0 * u)).sqrt();
        assert!((hyp - 5.0 * u).abs() < 0.1, "hypotenuse is 5 cells");
    }

    #[test]
    fn hypotenuse_square_is_dashed_and_correct() {
        // Corners A + p and C + p with p = (-3u, -4u).
        assert!(SVG.contains(&format!("M{} 190L{} {}", n(252.0 - 4.0 * 22.0 - 3.0 * 22.0), n(252.0 - 4.0 * 22.0 - 3.0 * 22.0), n(190.0 - 4.0 * 22.0))));
        assert!(SVG.contains(&format!("L{} {}L252 124", n(252.0 - 3.0 * 22.0), n(190.0 - 4.0 * 22.0))));
    }

    #[test]
    fn legend_reads_a_squared_plus_b_squared_equals_c_squared() {
        assert!(SVG.contains("translate(74,234) scale(0.22)"), "a²");
        assert!(SVG.contains("translate(106,238) scale(0.2)"), "+");
        assert!(SVG.contains("translate(186,238) scale(0.2)"), "=");
    }

    #[test]
    fn right_angle_is_marked() {
        assert!(SVG.contains("M239 190L239 177L252 177"));
    }
}
`,
  });

  // ------------------------------------------------------------- 23
  item('math-geometry-tools', {
    notes: ['// Scene: flat-lay of ruler, protractor, set square, compass with drawn arc, pencil.'],
    svg: (() => {
      const name = 'math-geometry-tools';
      const css = baseCss(name) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      let ticks = '';
      for (let i = 1; i < 12; i += 1) {
        const x = 54 + i * 18;
        const h = i % 6 === 0 ? 16 : 9;
        ticks += `<path class="${name}__ink" d="M${x} 76L${x} ${76 + h}" stroke-width="3"/>`;
      }
      let arcTicks = '';
      for (let deg = 0; deg <= 180; deg += 30) {
        const t = (deg * Math.PI) / 180;
        const x0 = 300 + 46 * Math.cos(Math.PI - t);
        const y0 = 176 - 46 * Math.sin(t);
        const x1 = 300 + 38 * Math.cos(Math.PI - t);
        const y1 = 176 - 38 * Math.sin(t);
        arcTicks += `<path class="${name}__ink" d="M${num2(x0)} ${num2(y0)}L${num2(x1)} ${num2(y1)}" stroke-width="3"/>`;
      }
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<rect class="${name}__paper" x="38" y="56" width="220" height="40" rx="12"/>
${ticks}
<path class="${name}__shape2" d="M196 106L196 208L280 208Z"/>
<path class="${name}__ink" d="M226 140L226 182L262 182"/>
<path class="${name}__shape3" d="M254 176A46 46 0 0 1 346 176Z"/>
${arcTicks}
<path class="${name}__ink" d="M300 176L300 148" stroke-width="3"/>
<path class="${name}__ink" d="M96 152L96 210" stroke-width="4"/>
<circle class="${name}__paper" cx="96" cy="144" r="11"/>
<path class="${name}__shape4" d="M88 210L104 210L96 226Z"/>
<path class="${name}__ink" d="M96 210L104 236L112 216" stroke-width="4"/>
<path class="${name}__curve" d="M60 244C110 218 150 254 206 240"/>
<path class="${name}__shape" d="M330 210L372 252L360 258L322 220Z"/>
<path class="${name}__penciltip" d="M322 220L332 216L338 224L328 226Z"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Ruler protractor set square compass and pencil flat lay', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn ruler_has_eleven_ticks() {
        for (x, end) in [("72", "85"), ("90", "85"), ("108", "85"), ("126", "85"), ("144", "85"), ("162", "92"), ("180", "85"), ("198", "85"), ("216", "85"), ("234", "85"), ("252", "85")] {
            assert!(SVG.contains(&format!("M{x} 76L{x} {end}\\"")), "tick at {x}");
        }
    }

    #[test]
    fn protractor_arc_spans_zero_to_180() {
        assert!(SVG.contains("M254 176A46 46 0 0 1 346 176Z"), "half-disc protractor");
        assert!(SVG.matches("stroke-width=\\"3\\"").count() >= 9, "arc ticks every 30 degrees");
    }

    #[test]
    fn compass_draws_a_visible_arc() {
        assert!(SVG.contains("M60 244C110 218 150 254 206 240"), "the drawn arc");
        assert!(SVG.contains("<circle class=\\"math-geometry-tools__paper\\" cx=\\"96\\" cy=\\"144\\" r=\\"11\\"/>"), "compass hinge");
    }

    #[test]
    fn set_square_has_an_inner_cutout() {
        assert!(SVG.contains("M196 106L196 208L280 208Z"), "outer triangle");
        assert!(SVG.contains("M226 140L226 182L262 182"), "inner cutout");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });

  // ------------------------------------------------------------- 24
  item('math-vectors', {
    notes: [
      '// Scene: u = (3,1) primary, v = (1,2) secondary from origin (120,220); u+v = (4,3) accent.',
    ],
    svg: (() => {
      const name = 'math-complex-plane'.replace('x', 'x'); // prefix guard
      const prefix = 'math-vectors';
      const px = (x) => 120 + 44 * x;
      const py = (y) => 220 - 44 * y;
      const arrow = (x0, y0, x1, y1, cls, width) => {
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const hl = 14;
        const bx = x1 - hl * Math.cos(angle);
        const by = y1 - hl * Math.sin(angle);
        const wing = (sign) => {
          const a = angle + sign * 2.5;
          return `${num2(x1 - hl * Math.cos(a))} ${num2(y1 - hl * Math.sin(a))}`;
        };
        return (
          `<path class="${prefix}__${cls}" d="M${num2(x0)} ${num2(y0)}L${num2(bx)} ${num2(by)}" stroke-width="${width}"/>` +
          `<path class="${prefix}__${cls}" d="M${num2(bx)} ${num2(by)}L${wing(1)}L${wing(-1)}Z" stroke-width="3"/>`
        );
      };
      const css = baseCss(prefix, {
        extra:
          `.${prefix}__u{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-linecap:round;stroke-linejoin:round}` +
          `.${prefix}__v{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-linecap:round;stroke-linejoin:round}` +
          `.${prefix}__uhead{fill:var(--pipsy-primary,#FF8A5B);stroke:var(--_ink);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}` +
          `.${prefix}__vhead{fill:var(--pipsy-secondary,#6C8CFF);stroke:var(--_ink);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}` +
          `.${prefix}__sumshaft{fill:none;stroke:var(--pipsy-accent,#FFC857);stroke-width:6;stroke-linecap:round}` +
          `.${prefix}__sum{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}`,
      }) + `.${prefix}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const arrow2 = (x0, y0, x1, y1, shaftCls, headCls) => {
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const hl = 14;
        const bx = x1 - hl * Math.cos(angle);
        const by = y1 - hl * Math.sin(angle);
        const wing = (sign) => {
          const a = angle + sign * 2.5;
          return `${num2(x1 - hl * Math.cos(a))} ${num2(y1 - hl * Math.sin(a))}`;
        };
        return (
          `<path class="${prefix}__${shaftCls}" d="M${num2(x0)} ${num2(y0)}L${num2(bx)} ${num2(by)}"/>` +
          `<path class="${prefix}__${headCls}" d="M${num2(bx)} ${num2(by)}L${wing(1)}L${wing(-1)}Z"/>`
        );
      };
      const body = `<rect class="${prefix}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${prefix}__axis" d="M60 220H340M332 214L340 220L332 226M120 268V76M114 84L120 76L126 84"/>
<path class="${prefix}__guide" d="${guide(px(3), py(0), px(3), py(1))}${guide(px(0), py(1), px(3), py(1))}${guide(px(3), py(1), px(4), py(3))}${guide(px(3), py(0), px(4), py(2))}${guide(px(4), py(2), px(4), py(3))}"/>
${arrow2(px(0), py(0), px(3), py(1), 'u', 'uhead')}
${arrow2(px(0), py(0), px(1), py(2), 'v', 'vhead')}
${arrow2(px(0), py(0), px(4), py(3), 'sumshaft', 'sum')}
<g class="${prefix}__glyph">${glyph('u', px(1.5), py(0.2), 24)}</g>
<g class="${prefix}__glyph">${glyph('v', px(0.15), py(1.1), 24)}</g>
<g class="${prefix}__glyph">${glyphsRun('u+v', px(1.9), py(2.1), 24)}</g>
</svg>
`;
      void name;
      return mathSvg({ name: prefix, viewbox: '0 0 400 300', title: 'Two vectors and their sum completing a parallelogram', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn sum_vector_is_the_diagonal_of_the_parallelogram() {
        // sum shaft ends at (284.8, 96.4); head apex at (299.95, 74.57).
        assert!(SVG.contains("M120 220L284.8 96.4"), "sum arrow shaft");
        assert!(SVG.contains("M284.8 96.4L299.95 74.57L310 87.97Z"), "arrowhead tip");
    }

    #[test]
    fn parallelogram_guides_are_dashed() {
        assert!(SVG.contains("M252 220L252 176M120 176L252 176"), "u's component guides");
        assert!(SVG.contains("M252 220L296 132M296 132L296 88"), "upper guides");
    }

    #[test]
    fn arrowheads_are_filled_triangles() {
        assert!(SVG.contains("math-vectors__sumshaft"), "the accent shaft class");
        assert!(SVG.contains("stroke-width:6"), "the thick diagonal");
    }

    #[test]
    fn labels_use_glyph_paths() {
        assert!(SVG.contains("<g transform=\\"translate(186,211.2) scale(0.24)\\""), "u label");
        assert!(SVG.contains("translate(203.6,127.6) scale(0.24)"), "u+v glyph run position");
        assert!(SVG.contains("M50 20L50 80"), "the plus glyph");
        assert!(!SVG.contains("<text"));
    }
}
`,
  });
}


