// Calculus batch: items 09–14 (see MATH-PACK.md). Imported by compute.mjs.
import { glyph, glyphsRun } from './glyphs.mjs';
import { axes, guide, curve, num, num2, PRIMARY, ACCENT, SECONDARY, MINT, INK } from './lib.mjs';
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

export function registerCalculus(item) {
  // ------------------------------------------------------------- 09
  item('math-limit-infinity', {
    notes: ['// Scene: y = 2 + 3/x flattening toward the dashed asymptote y = 2 as x grows.'],
    svg: (() => {
      const f = (x) => 196 - 96 / x; // py(x) for y = 2 + 3/x with px = 27 + 26x
      const px = (x) => 27 + 26 * x;
      const name = 'math-limit-infinity';
      const css =
        baseCss(name, {
          extra:
            `.${name}__runner{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;animation:${name}__run 5s ease-out infinite alternate}` +
            `@keyframes ${name}__run{0%{transform:translate(0,0)}25%{transform:translate(26px,48px)}50%{transform:translate(78px,72px)}75%{transform:translate(178px,84px)}100%{transform:translate(286px,88px)}}` +
            `@media (prefers-reduced-motion:reduce){.${name}__runner{animation:none;transform:translate(286px,88px)}}`,
        }) +
        `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="${axes(40, 260, 372, 32)}"/>
<path class="${name}__guide" d="${guide(120, 196, 368, 196)}"/>
<path class="${name}__curve" d="${curve((sx) => f((sx - 27) / 26), px(0.75), px(12), 60)}"/>
<g class="${name}__glyph">${glyphsRun('→∞', 296, 264, 22)}</g>
<circle class="${name}__runner" cx="53" cy="100" r="8"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A curve flattening toward a horizontal asymptote', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    /// py(x) for y = 2 + 3/x drawn with px = 27 + 26x, py = 196 - 96/x.
    fn curve_y(x: f32) -> f32 {
        196.0 - 96.0 / x
    }
${RUST_FMT}
    #[test]
    fn runner_keyframes_track_the_curve() {
        for (dx, dy) in [(0.0f32, 0.0), (26.0, 48.0), (78.0, 72.0), (178.0, 84.0), (286.0, 88.0)] {
            let px = 53.0 + dx;
            let x = (px - 27.0) / 26.0;
            let expected = curve_y(x);
            assert!(
                (100.0 + dy - expected).abs() < 1.5,
                "keyframe ({dx},{dy}) is off the curve: expected y {}, got {}",
                n(expected),
                n(100.0 + dy)
            );
        }
    }

    #[test]
    fn curve_flattens_eight_pixels_above_the_asymptote() {
        let asymptote = 196.0;
        let end = curve_y(12.0);
        assert!((asymptote - end).abs() < 10.0, "curve end too far from the asymptote");
        assert!(SVG.contains(&format!("L{} {}", n(27.0 + 26.0 * 12.0), n(end))));
        assert!(SVG.contains("M120 196L368 196"));
    }

    #[test]
    fn reduced_motion_stops_at_the_far_end() {
        assert!(SVG.contains("prefers-reduced-motion:reduce"));
        assert!(SVG.contains("animation:none;transform:translate(286px,88px)"));
    }

    #[test]
    fn glyphs_are_paths_not_text() {
        assert!(SVG.contains("<g class=\\"math-limit-infinity__glyph\\">"));
        assert!(!SVG.contains("<text"));
        assert!(SVG.contains("M74 50L128 50"), "the arrow shaft of →");
    }
}
`,
  });

  // ------------------------------------------------------------- 10
  item('math-derivative-tangent', {
    notes: [
      '// Scene: y = x^3/6 - x + 3 with its true tangent sliding along the curve.',
      '// Math: screen slope = 0.75 * f\'(x); 12 keyframes of translate + rotate.',
    ],
    svg: (() => {
      const name = 'math-derivative-tangent';
      const f = (x) => x * x * x / 6 - x + 3;
      const df = (x) => x * x / 2 - 1;
      const px = (x) => 200 + 60 * x;
      const py = (x) => 260 - 45 * f(x);
      const kfs = [];
      for (let i = 0; i < 12; i += 1) {
        const x = -2.5 + (5 * i) / 11;
        const angle = Math.atan(0.75 * df(x)) * (180 / Math.PI);
        kfs.push({ x, tx: px(x), ty: py(x), angle });
      }
      const pct = (i, total) => `${Math.round((i / total) * 100)}%`;
      const slopeKfs = kfs
        .map((k, i) => `${pct(i, kfs.length - 1)}{transform:translate(${num(k.tx)}px,${num(k.ty)}px) rotate(${num2(k.angle)}deg)}`)
        .join('');
      const dotKfs = kfs
        .map((k, i) => `${pct(i, kfs.length - 1)}{transform:translate(${num(k.tx)}px,${num(k.ty)}px)}`)
        .join('');
      const reduced = kfs[0];
      const css =
        baseCss(name, {
          extra:
            `.${name}__mover{animation:${name}__slope 6s linear infinite alternate}` +
            `.${name}__dotmover{animation:${name}__slide 6s linear infinite alternate}` +
            `.${name}__tangent{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:4;stroke-linecap:round}` +
            `.${name}__wedge{fill:var(--pipsy-primary,#FF8A5B);opacity:0.3;stroke:none}` +
            `@keyframes ${name}__slope{${slopeKfs}}` +
            `@keyframes ${name}__slide{${dotKfs}}` +
            `@media (prefers-reduced-motion:reduce){.${name}__mover{animation:none;transform:translate(${num(reduced.tx)}px,${num(reduced.ty)}px) rotate(${num2(reduced.angle)}deg)}.${name}__dotmover{animation:none;transform:translate(${num(reduced.tx)}px,${num(reduced.ty)}px)}}`,
        });
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="${axes(40, 260, 372, 32)}"/>
<path class="${name}__curve" d="${curve((sx) => py((sx - 200) / 60), px(-2.6), px(2.6), 65)}"/>
<g class="${name}__mover"><path class="${name}__wedge" d="M0 0L30 0L30 -22Z"/><path class="${name}__tangent" d="M-44 0L44 0"/></g>
<circle class="${name}__dot ${name}__dotmover" cx="0" cy="0" r="7"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A tangent line sliding along a curve', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    fn f(x: f32) -> f32 {
        x * x * x / 6.0 - x + 3.0
    }

    fn df(x: f32) -> f32 {
        x * x / 2.0 - 1.0
    }

    #[test]
    fn all_twelve_keyframes_are_true_tangents() {
        for i in 0..12 {
            let x = -2.5 + 5.0 * i as f32 / 11.0;
            let tx = 200.0 + 60.0 * x;
            let ty = 260.0 - 45.0 * f(x);
            let angle = f32::atan(0.75 * df(x)) * 180.0 / core::f32::consts::PI;
            assert!(
                SVG.contains(&format!("translate({}px,{}px) rotate({}deg)", n(tx), n(ty), n2(angle))),
                "missing true tangent keyframe at x = {x}"
            );
        }
    }

    #[test]
    fn the_dot_rides_the_curve_without_rotation() {
        let tx = 200.0 + 60.0;
        let ty = 260.0 - 45.0 * f(1.0);
        assert!(SVG.contains(&format!("{{transform:translate({}px,{}px)}}", n(tx), n(ty))));
    }

    #[test]
    fn endpoints_of_the_curve_are_exact() {
        let x0 = -2.6f32;
        let x1 = 2.6f32;
        assert!(SVG.contains(&format!("M{} {}", n(200.0 + 60.0 * x0), n(260.0 - 45.0 * f(x0)))));
        assert!(SVG.contains(&format!("L{} {}", n(200.0 + 60.0 * x1), n(260.0 - 45.0 * f(x1)))));
    }

    #[test]
    fn reduced_motion_holds_a_positive_slope() {
        let angle = f32::atan(0.75 * df(-2.5)) * 180.0 / core::f32::consts::PI;
        assert!(angle > 45.0, "static frame should show a clearly positive slope");
        assert!(SVG.contains(&format!("rotate({}deg)", n2(angle))));
    }
}
`,
  });

  // ------------------------------------------------------------- 11
  item('math-integral-area', {
    notes: [
      '// Scene: y = 3 + 1.6 sin(0.9x) over [0.4, 6.4]; Riemann layers 4/8/16 then the smooth area.',
    ],
    svg: (() => {
      const name = 'math-integral-area';
      const a = 0.4;
      const b = 6.4;
      const f = (x) => 3 + 1.6 * Math.sin(0.9 * x);
      const px = (x) => 60 + 48 * x;
      const py = (x) => 260 - 42 * f(x);
      const rects = (count) => {
        const h = (b - a) / count;
        let out = '';
        for (let i = 0; i < count; i += 1) {
          const x = a + i * h;
          const top = py(x);
          out += `<rect class="${name}__rect" x="${num(px(x))}" y="${num(top)}" width="${num(48 * h)}" height="${num(260 - top)}"/>`;
        }
        return out;
      };
      const areaPath = curve((sx) => py((sx - 60) / 48), px(a), px(b), 81) + `L${num(px(b))} 260L${num(px(a))} 260Z`;
      const css =
        baseCss(name, {
          extra:
            `.${name}__rect{fill:var(--pipsy-primary,#FF8A5B);fill-opacity:0.35;stroke:var(--_ink);stroke-width:2}` +
            `.${name}__area{fill:var(--pipsy-primary,#FF8A5B);fill-opacity:0.25;stroke:none;animation:${name}__reveal 6s ease-in-out infinite}` +
            `.${name}__l1{animation:${name}__show1 6s ease-in-out infinite}` +
            `.${name}__l2{animation:${name}__show2 6s ease-in-out infinite}` +
            `.${name}__l3{animation:${name}__show3 6s ease-in-out infinite}` +
            `@keyframes ${name}__show1{0%{opacity:0}6%{opacity:0}14%{opacity:1}88%{opacity:1}96%{opacity:0}100%{opacity:0}}` +
            `@keyframes ${name}__show2{0%{opacity:0}26%{opacity:0}36%{opacity:1}88%{opacity:1}96%{opacity:0}100%{opacity:0}}` +
            `@keyframes ${name}__show3{0%{opacity:0}46%{opacity:0}56%{opacity:1}88%{opacity:1}96%{opacity:0}100%{opacity:0}}` +
            `@keyframes ${name}__reveal{0%{opacity:0}72%{opacity:0}86%{opacity:1}92%{opacity:1}100%{opacity:0}}` +
            `@media (prefers-reduced-motion:reduce){.${name}__l1,.${name}__l2{opacity:0}.${name}__l3,.${name}__area{animation:none;opacity:1}}`,
        }) +
        `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="${axes(40, 260, 372, 32)}"/>
<g class="${name}__l1">${rects(4)}</g>
<g class="${name}__l2">${rects(8)}</g>
<g class="${name}__l3">${rects(16)}</g>
<path class="${name}__guide" d="${guide(px(a), py(a), px(a), 260)}${guide(px(b), py(b), px(b), 260)}"/>
<path class="${name}__curve" d="${curve((sx) => py((sx - 60) / 48), px(a), px(b), 81)}"/>
<path class="${name}__area" d="${areaPath}"/>
<g class="${name}__glyph">${glyph('∫', 22, 30, 40)}</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Riemann rectangles refining into the area under a curve', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    fn f(x: f32) -> f32 {
        3.0 + 1.6 * f32::sin(0.9 * x)
    }

    #[test]
    fn twenty_eight_riemann_rectangles_in_three_layers() {
        assert_eq!(SVG.matches("<rect class=\\"math-integral-area__rect\\"").count(), 28);
        assert!(SVG.contains("math-integral-area__l1"));
        assert!(SVG.contains("math-integral-area__l3"));
    }

    #[test]
    fn rectangle_tops_follow_the_function() {
        for x in [0.4f32, 1.9, 3.4, 4.9] {
            let expected = 260.0 - 42.0 * f(x);
            assert!(
                SVG.contains(&format!("y=\\"{}\\"", n(expected))),
                "missing rectangle top at x = {x}: y = {}",
                n(expected)
            );
        }
    }

    #[test]
    fn area_reaches_the_baseline() {
        assert!(SVG.contains(&format!("L{} 260L{} 260Z", n(60.0 + 48.0 * 6.4), n(60.0 + 48.0 * 0.4))));
    }

    #[test]
    fn reduced_motion_shows_the_refined_layer_and_area() {
        assert!(SVG.contains(".math-integral-area__l1,.math-integral-area__l2{opacity:0"));
        assert!(SVG.contains(".math-integral-area__l3,.math-integral-area__area{animation:none;opacity:1}"));
    }
}
`,
  });

  // ------------------------------------------------------------- 12
  item('math-sequence-convergence', {
    notes: [
      '// Scene: u_n = 1 + (-1)^n / n for n = 1..10 around the dashed line l = 1',
      '// with the epsilon band [0.75, 1.25]; dots inside the band turn mint.',
    ],
    svg: (() => {
      const name = 'math-sequence-convergence';
      const u = (n) => 1 + (n % 2 === 0 ? 1 : -1) / n;
      const px = (n) => 60 + 30 * n;
      const py = (v) => 260 - 90 * v;
      const eps = 0.25;
      let dots = '';
      for (let n = 1; n <= 10; n += 1) {
        const inside = Math.abs(u(n) - 1) <= eps;
        const delay = `animation-delay:${num2(-(5 - 0.4 * n))}s`;
        dots += `<circle class="${name}__dot ${name}__a${n}" cx="${num(px(n))}" cy="${num(py(u(n)))}" r="6.5"/>`;
        if (inside) {
          dots += `<circle class="${name}__mint ${name}__m${n}" cx="${num(px(n))}" cy="${num(py(u(n)))}" r="6.5"/>`;
        }
      }
      const dotClasses =
        `.${name}__dot{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;animation:${name}__appear 5s linear infinite}` +
        `.${name}__mint{fill:var(--pipsy-mint,#7DD8B0);stroke:var(--_ink);stroke-width:3;animation:${name}__appear 5s linear infinite}` +
        `.${name}__band{fill:var(--pipsy-secondary,#6C8CFF);opacity:0.15;stroke:none}` +
        [...Array(10).keys()]
          .map((i) => `.${name}__a${i + 1}{${delayOf(i + 1)}}`)
          .join('') +
        [...Array(10).keys()]
          .filter((i) => Math.abs(u(i + 1) - 1) <= eps)
          .map((i) => `.${name}__m${i + 1}{${delayOf(i + 1, 0.15)}}`)
          .join('') +
        `@keyframes ${name}__appear{0%{opacity:0}6%{opacity:1}100%{opacity:1}}` +
        `@media (prefers-reduced-motion:reduce){.${name}__dot,.${name}__mint{animation:none;opacity:1}}`;
      function delayOf(n, extra = 0) {
        return `animation-delay:${num2(-(5 - 0.4 * n - extra))}s`;
      }
      const css = baseCss(name, { extra: dotClasses });
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="${axes(40, 260, 372, 32)}"/>
<rect class="${name}__band" x="40" y="${num(py(1 + eps))}" width="330" height="${num(py(1 - eps) - py(1 + eps))}"/>
<path class="${name}__guide" d="${guide(40, py(1), 370, py(1))}${guide(40, py(1 + eps), 370, py(1 + eps))}${guide(40, py(1 - eps), 370, py(1 - eps))}"/>
${dots}
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A sequence whose dots settle into the epsilon band', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    fn u(n: f32) -> f32 {
        1.0 + (if n as i64 % 2 == 0 { 1.0 } else { -1.0 }) / n
    }

    #[test]
    fn ten_dots_seven_of_them_mint() {
        assert_eq!(SVG.matches("<circle").count(), 17, "10 accent dots + 7 mint overlays");
        assert_eq!(SVG.matches("math-sequence-convergence__mint").count(), 7);
    }

    #[test]
    fn band_is_epsilon_around_one() {
        let top = 260.0 - 90.0 * 1.25;
        let bottom = 260.0 - 90.0 * 0.75;
        assert!(SVG.contains(&format!("y=\\"{}\\" width=\\"330\\" height=\\"{}\\"", n(top), n(bottom - top))));
        assert!(SVG.contains("M40 170L370 170"), "the dashed line at l = 1");
    }

    #[test]
    fn known_terms_land_on_the_right_pixels() {
        assert!(SVG.contains("cy=\\"125\\""), "u2 = 1.5");
        assert!(SVG.contains("cy=\\"200\\""), "u3 = 2/3");
        assert!(SVG.contains("cx=\\"90\\""), "n = 1");
        assert!(SVG.contains("cx=\\"360\\""), "n = 10");
    }

    #[test]
    fn staggered_appearance_and_reduced_motion() {
        assert!(SVG.contains("animation-delay:-4.6s"), "first dot");
        assert!(SVG.contains("animation-delay:-1.15s"), "a mint overlay");
        assert!(SVG.contains("prefers-reduced-motion:reduce"));
        assert!(SVG.contains(".math-sequence-convergence__dot,.math-sequence-convergence__mint{animation:none;opacity:1}"));
    }
}
`,
  });

  // ------------------------------------------------------------- 13
  item('math-continuity-jump', {
    notes: [
      '// Scene: left panel — smooth curve, pencil touching it, mint check;',
      '// right panel — jump discontinuity with open/closed dots, lifted pencil, coral cross.',
    ],
    svg: (() => {
      const name = 'math-continuity-jump';
      const css = baseCss(name, {
        extra:
          `.${name}__mintline{fill:none;stroke:var(--pipsy-mint,#7DD8B0);stroke-width:7;stroke-linecap:round;stroke-linejoin:round}` +
          `.${name}__coral{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:7;stroke-linecap:round}` +
          `.${name}__pencilbody{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;stroke-linejoin:round}` +
          `.${name}__penciltip{fill:var(--pipsy-cream,#FFF6E9);stroke:var(--_ink);stroke-width:3;stroke-linejoin:round}` +
          `.${name}__graphite{fill:var(--_ink);stroke:none}`,
      });
      const pencil = 'M-7 -48L7 -48L7 -2L-7 -2Z';
      const tip = 'M-7 -2L7 -2L0 12Z';
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<rect class="${name}__paper" x="20" y="42" width="172" height="222" rx="20"/>
<rect class="${name}__paper" x="208" y="42" width="172" height="222" rx="20"/>
<path class="${name}__axis" d="M40 238H176M170 232L176 238L170 244M40 238V132M34 138L40 132L46 138"/>
<path class="${name}__curve" d="M48 208C84 158 122 196 168 148"/>
<g transform="translate(122 182) rotate(24)"><path class="${name}__pencilbody" d="${pencil}"/><path class="${name}__penciltip" d="${tip}"/><path class="${name}__graphite" d="M-2.5 9L2.5 9L0 13.5Z"/></g>
<path class="${name}__mintline" d="M118 68L134 88L164 50"/>
<path class="${name}__axis" d="M232 238H368M362 232L368 238L362 244M232 238V132M226 138L232 132L238 138"/>
<path class="${name}__curve" d="M240 208C274 158 302 150 316 150"/>
<path class="${name}__curve" d="M316 112C338 112 356 126 366 142"/>
<path class="${name}__guide" d="M316 150L316 112"/>
<circle class="${name}__open" cx="316" cy="150" r="6"/>
<circle class="${name}__closed" cx="316" cy="112" r="6.5"/>
<g transform="translate(336 84) rotate(38)"><path class="${name}__pencilbody" d="${pencil}"/><path class="${name}__penciltip" d="${tip}"/><path class="${name}__graphite" d="M-2.5 9L2.5 9L0 13.5Z"/></g>
<path class="${name}__coral" d="M244 66L266 88M266 66L244 88"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Drawing without lifting the pencil versus jumping', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn jump_is_marked_with_open_and_closed_dots() {
        assert!(SVG.contains("<circle class=\\"math-continuity-jump__open\\" cx=\\"316\\" cy=\\"150\\" r=\\"6\\"/>"));
        assert!(SVG.contains("<circle class=\\"math-continuity-jump__closed\\" cx=\\"316\\" cy=\\"112\\" r=\\"6.5\\"/>"));
        assert!(SVG.contains("M316 150L316 112"), "dashed connector across the jump");
    }

    #[test]
    fn verdicts_are_shapes_not_text() {
        assert!(SVG.contains("math-continuity-jump__mintline"), "mint check");
        assert!(SVG.contains("M244 66L266 88M266 66L244 88"), "coral cross");
        assert!(!SVG.contains("<text"));
    }

    #[test]
    fn two_pencils_one_touching_one_lifted() {
        assert_eq!(SVG.matches("math-continuity-jump__pencilbody").count(), 2);
        assert!(SVG.contains("translate(122 182) rotate(24)"));
        assert!(SVG.contains("translate(336 84) rotate(38)"));
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
        assert!(!SVG.contains("animation:"));
    }
}
`,
  });

  // ------------------------------------------------------------- 14
  item('math-infinity-loop', {
    notes: [
      '// Scene: a lemniscate of Bernoulli (a = 62, center 100,100) with a traveling dash and a pulsing bead.',
    ],
    svg: (() => {
      const name = 'math-infinity-loop';
      const a = 62.0;
      const cx = 100;
      const cy = 100;
      const pt = (t) => {
        const s = Math.sin(t);
        const c = Math.cos(t);
        const d = 1 + s * s;
        return [cx + (a * c) / d, cy + (a * s * c) / d];
      };
      let d = '';
      for (let i = 0; i <= 72; i += 1) {
        const [x, y] = pt((i * 2 * Math.PI) / 72);
        d += `${i === 0 ? 'M' : 'L'}${num2(x)} ${num2(y)}`;
      }
      d += 'Z';
      const css = baseCss(name, {
        extra:
          `.${name}__loop{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:6;stroke-linecap:round}` +
          `.${name}__dash{fill:none;stroke:var(--pipsy-accent,#FFC857);stroke-width:5;stroke-linecap:round;stroke-dasharray:16 20;animation:${name}__travel 3.6s linear infinite}` +
          `.${name}__bead{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;animation:${name}__pulse 3s ease-in-out infinite}` +
          `@keyframes ${name}__travel{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-72}}` +
          `@keyframes ${name}__pulse{0%,100%{opacity:1}50%{opacity:0.45}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__dash,.${name}__bead{animation:none}}`,
      });
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<path class="${name}__loop" d="${d}"/>
<path class="${name}__dash" d="${d}"/>
<circle class="${name}__bead" cx="162" cy="100" r="8"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'An endless figure-eight loop with a bead', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn lemniscate_spans_the_canvas_and_closes() {
        assert!(SVG.contains("M162 100"), "t = 0 is the right tip");
        assert!(SVG.contains("Z"), "the loop closes");
        // The left tip mirrors the right one around x = 100.
        assert!(SVG.contains("L38 100"), "t = pi is the left tip");
    }

    #[test]
    fn dash_travels_by_dashoffset_only() {
        assert!(SVG.contains("stroke-dasharray:16 20"));
        assert!(SVG.contains("@keyframes math-infinity-loop__travel{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-72}}"));
        assert!(!SVG.contains("d=\\"M"), "no path morphing: the animated path data never changes");
    }

    #[test]
    fn bead_pulses_between_two_opacities() {
        assert!(SVG.contains("@keyframes math-infinity-loop__pulse{0%,100%{opacity:1}50%{opacity:0.45}}"));
        assert!(SVG.contains("<circle class=\\"math-infinity-loop__bead\\" cx=\\"162\\" cy=\\"100\\" r=\\"8\\"/>"));
    }

    #[test]
    fn reduced_motion_freezes_both() {
        assert!(SVG.contains(".math-infinity-loop__dash,.math-infinity-loop__bead{animation:none}"));
    }
}
`,
  });
}
