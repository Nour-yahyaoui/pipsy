// Data, probability and sets: items 25–27 (see MATH-PACK.md).
import { glyph, glyphsRun } from './glyphs.mjs';
import { guide, num, num2 } from './lib.mjs';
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

export function registerData(item) {
  // ------------------------------------------------------------- 25
  item('math-probability-dice', {
    notes: [
      '// Scene: two rounded dice at rest on 3 and 4 (opposite faces sum to 7: 4 and 3).',
      '// Motion: tumble = translate+bounce with steps() switching between pip groups, settle on 3/4.',
    ],
    svg: (() => {
      const name = 'math-probability-dice';
      const pip = (cx, cy) => `<circle class="${name}__pip" cx="${num(cx)}" cy="${num(cy)}" r="7"/>`;
      const die = (x, y) =>
        `<rect class="${name}__die" x="${x}" y="${y}" width="92" height="92" rx="22"/>` +
        `<rect class="${name}__side" x="${x}" y="${y}" width="92" height="92" rx="22" transform="translate(8 10)"/>`;
      const pips3 = (x, y) => pip(x + 26, y + 26) + pip(x + 46, y + 46) + pip(x + 66, y + 66);
      const pips4 = (x, y) => pip(x + 26, y + 26) + pip(x + 66, y + 26) + pip(x + 26, y + 66) + pip(x + 66, y + 66);
      const pips1 = (x, y) => pip(x + 46, y + 46);
      const pips6 = (x, y) => pip(x + 26, y + 22) + pip(x + 66, y + 22) + pip(x + 26, y + 46) + pip(x + 66, y + 46) + pip(x + 26, y + 70) + pip(x + 66, y + 70);
      const css = baseCss(name, {
        extra:
          `.${name}__die{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__side{fill:var(--pipsy-ink,#3B2F4A);opacity:0.14;stroke:none;animation:${name}__tumbleL 4s ease-in-out infinite}` +
          `.${name}__pip{fill:var(--_ink);stroke:none}` +
          `.${name}__shadow{fill:var(--_ink);opacity:0.10;stroke:none}` +
          `.${name}__groupA{animation:${name}__flipA 4s steps(1,end) infinite}` +
          `.${name}__groupB{opacity:0;animation:${name}__flipB 4s steps(1,end) infinite}` +
          `.${name}__throw{animation:${name}__hop 4s ease-in-out infinite}` +
          `@keyframes ${name}__tumbleL{0%{transform:translate(10px,12px)}25%{transform:translate(14px,6px)}50%{transform:translate(6px,14px)}75%{transform:translate(12px,10px)}100%{transform:translate(10px,12px)}}` +
          `@keyframes ${name}__flipA{0%,100%{opacity:1}10%,90%{opacity:0}}` +
          `@keyframes ${name}__flipB{0%,100%{opacity:0}10%,90%{opacity:1}}` +
          `@keyframes ${name}__hop{0%{transform:translate(0,0)}20%{transform:translate(0,-34px)}40%{transform:translate(0,0)}55%{transform:translate(0,-16px)}70%,100%{transform:translate(0,0)}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__side,.${name}__throw{animation:none;opacity:1;transform:none}.${name}__groupA{animation:none;opacity:1}.${name}__groupB{animation:none;opacity:0}}`,
      });
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<ellipse class="${name}__shadow" cx="100" cy="170" rx="80" ry="10"/>
<g class="${name}__throw">
${die(14, 48)}
<g class="${name}__groupA">${pips3(14, 48)}</g>
<g class="${name}__groupB">${pips6(14, 48)}</g>
</g>
<g class="${name}__throw">
${die(94, 74)}
<g class="${name}__groupA">${pips4(94, 74)}</g>
<g class="${name}__groupB">${pips1(94, 74)}</g>
</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'Two tumbling dice settling on three and four', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn resting_faces_show_three_and_four() {
        // Group A holds the resting pips and stays visible in reduced motion.
        let group_a = SVG.split("__groupA\\">").nth(1).unwrap().to_string();
        let a = group_a.split("</g>").next().unwrap();
        assert_eq!(a.matches("__pip").count(), 7, "3 pips + 4 pips");
        // Dice pips sit on a 26/46/66 grid inside each 92px face.
        assert!(a.contains("cx=\\"40\\""), "die 1 left pip");
        assert!(a.contains("cx=\\"160\\""), "die 2 right pip");
    }

    #[test]
    fn opposite_faces_sum_to_seven() {
        // The alternate faces shown mid-tumble are 6 and 1 (3+4 rest, 6+1 flip).
        let group_b = SVG.split("__groupB\\">").nth(1).unwrap().to_string();
        let b = group_b.split("</g>").next().unwrap();
        assert_eq!(b.matches("__pip").count(), 7, "6 pips + 1 pip");
    }

    #[test]
    fn tumble_uses_transform_and_steps_only() {
        assert!(SVG.contains("steps(1,end)"));
        assert!(SVG.contains("translate(0,-34px)"), "bounce keyframes");
        assert!(!SVG.contains("rotate3d") && !SVG.contains("matrix3d"));
    }

    #[test]
    fn reduced_motion_shows_dice_at_rest() {
        assert!(SVG.contains(".math-probability-dice__groupB{opacity:0;"), "alternate faces hidden by default");
        assert!(SVG.contains(".math-probability-dice__groupB{animation:none;opacity:0}}"), "alternate faces stay hidden in reduced motion");
    }
}
`,
  });

  // ------------------------------------------------------------- 26
  item('math-statistics-chart', {
    notes: [
      '// Scene: histogram of a normal sample (mu=200, sigma=60) with 7 bars, Gaussian overlay and mean line.',
    ],
    svg: (() => {
      const name = 'math-statistics-chart';
      const mu = 200;
      const sigma = 60;
      const px = (v) => 40 + v;
      const py = (h) => 260 - 1.35 * h;
      const gaussRaw = (v) => 170 * Math.exp(-((v - mu) ** 2) / (2 * sigma * sigma));
      const gauss = (v) => (gaussRaw(v) > 158 ? 158 : gaussRaw(v));
      const counts = [12, 38, 92, 168, 96, 42, 14];
      const bars = counts
        .map((c, i) => `<rect class="${name}__bar${i + 1}" x="${px(64 + i * 40)}" y="${num(py(c))}" width="34" height="${num(260 - py(c))}" rx="6"/>`)
        .join('');
      const grows = counts
        .map((c, i) => `.${name}__bar${i + 1}{animation:${name}__grow 5s ease-out infinite;animation-delay:${num2(-(5 - 0.18 * (i + 1)))}s;transform-origin:${px(64 + i * 40 + 17)}px 260px;transform-box:view-box}`)
        .join('');
      const css = baseCss(name, {
        extra:
          grows +
          `.${name}__barclass{fill:var(--pipsy-primary,#FF8A5B);opacity:0.8;stroke:var(--_ink);stroke-width:2.5}` +
          `.${name}__gauss{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:4.5;stroke-linecap:round;stroke-dasharray:520;stroke-dashoffset:0;animation:${name}__draw 5s ease-out infinite}` +
          `@keyframes ${name}__grow{0%{opacity:0;transform:scaleY(0)}12%{opacity:1;transform:scaleY(1)}88%{opacity:1;transform:scaleY(1)}100%{opacity:0;transform:scaleY(0)}}` +
          `@keyframes ${name}__draw{0%{stroke-dashoffset:520;opacity:0}30%{opacity:1}55%{stroke-dashoffset:0;opacity:1}88%{opacity:1;stroke-dashoffset:0}100%{opacity:0;stroke-dashoffset:520}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__bar1,.${name}__bar2,.${name}__bar3,.${name}__bar4,.${name}__bar5,.${name}__bar6,.${name}__bar7,.${name}__gauss{animation:none;opacity:1;transform:none;stroke-dashoffset:0}}`,
      });
      const barsFixed = bars.replaceAll('class="math-statistics-chart__bar', 'class="math-statistics-chart__barclass math-statistics-chart__bar');
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<path class="${name}__axis" d="M40 260H368M360 254L368 260L360 266M40 260V40M34 48L40 40L46 48"/>
${barsFixed}
<path class="${name}__gauss" d="${curve((sx) => py(gauss((sx - 40) / 1)), px(48), px(352), 61)}"/>
<path class="${name}__guide" d="${guide(px(mu), 60, px(mu), 260)}"/>
<g class="${name}__glyph">${glyph('μ', px(mu) - 11, 44, 24)}</g>
</svg>
`;
      function curve(f, x0, x1, samples) {
        let out = '';
        for (let i = 0; i < samples; i += 1) {
          const t = i / (samples - 1);
          const x = x0 + (x1 - x0) * t;
          out += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(f(x))}`;
        }
        return out;
      }
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'A histogram under a Gaussian curve with the mean marked', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    fn gauss(v: f32) -> f32 {
        let raw = 170.0 * f32::exp(-((v - 240.0) * (v - 240.0)) / (2.0 * 60.0 * 60.0));
        if raw > 158.0 { 158.0 } else { raw }
    }

    #[test]
    fn seven_bars_grow_from_the_baseline() {
        assert_eq!(SVG.matches("<rect class=\\"math-statistics-chart__barclass").count(), 7);
        for (i, h) in [12usize, 38, 92, 168, 96, 42, 14].iter().enumerate() {
            let expected = 260.0 - 1.35 * *h as f32;
            assert!(SVG.contains(&format!("y=\\"{}\\"", n(expected))), "bar {} top", i + 1);
        }
    }

    #[test]
    fn gaussian_peaks_at_the_mean() {
        let peak = 260.0 - 1.35 * gauss(240.0); // clamped to 158 -> y = 46.7 (inside viewBox)
        assert!(SVG.contains(&format!("{} {}", n(240.0), n(peak))), "peak pixel at mu");
        let tail = 260.0 - 1.35 * gauss(90.0);
        assert!(tail > 200.0, "the tail hugs the baseline");
    }

    #[test]
    fn mean_line_is_dashed_at_mu() {
        assert!(SVG.contains("M240 60L240 260"));
        assert!(SVG.contains("<g transform=\\"translate(229,44) scale(0.24)\\""), "mu glyph");
    }

    #[test]
    fn curve_draws_in_with_dashoffset() {
        assert!(SVG.contains("stroke-dasharray:520"));
        assert!(SVG.contains("@keyframes math-statistics-chart__draw{0%{stroke-dashoffset:520;opacity:0}"));
        assert!(SVG.contains(".math-statistics-chart__bar1,.math-statistics-chart__bar2,.math-statistics-chart__bar3,.math-statistics-chart__bar4,.math-statistics-chart__bar5,.math-statistics-chart__bar6,.math-statistics-chart__bar7,.math-statistics-chart__gauss{animation:none"));
    }
}
`,
  });

  // ------------------------------------------------------------- 27
  item('math-sets-venn', {
    notes: [
      '// Scene: universe rectangle, circles A and B, intersection in accent with the cap glyph, union glyph aside.',
    ],
    svg: (() => {
      const name = 'math-sets-venn';
      const css = baseCss(name, {
        extra:
          `.${name}__universe{fill:none;stroke:var(--_ink);stroke-width:3.5;stroke-linejoin:round}` +
          `.${name}__a{fill:var(--pipsy-secondary,#6C8CFF);opacity:0.35;stroke:var(--_ink);stroke-width:4}` +
          `.${name}__b{fill:var(--pipsy-mint,#7DD8B0);opacity:0.35;stroke:var(--_ink);stroke-width:4}` +
          `.${name}__cap{fill:var(--pipsy-accent,#FFC857);opacity:0.85;stroke:var(--_ink);stroke-width:3.5}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      // Intersection lens of two circles r=78 at (164,150) and (236,150):
      // circle-line intersection at x = 200, y = 150 ± 57.45.
      const y = Math.sqrt(78 * 78 - 36 * 36);
      const lens = `M200 ${num2(150 - y)}A78 78 0 0 1 200 ${num2(150 + y)}A78 78 0 0 1 200 ${num2(150 - y)}Z`;
      const body = `<rect class="${name}__universe" x="40" y="52" width="272" height="196" rx="18"/>
<circle class="${name}__a" cx="164" cy="150" r="78"/>
<circle class="${name}__b" cx="236" cy="150" r="78"/>
<path class="${name}__cap" d="${lens}"/>
<g class="${name}__glyph">${glyph('A', 116, 138, 30)}</g>
<g class="${name}__glyph">${glyph('B', 262, 138, 30)}</g>
<g class="${name}__glyph">${glyph('∩', 190, 136, 28)}</g>
<g class="${name}__glyph">${glyph('∪', 330, 108, 30)}</g>
<path class="${name}__ink" d="M312 118L292 132" stroke-width="2.5"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Two overlapping sets with their intersection highlighted', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn lens_matches_the_circle_intersection() {
        // r=78, d=72 between centers -> half-chord = sqrt(78^2 - 36^2) = 69.19.
        let half = (78.0f32 * 78.0 - 36.0 * 36.0).sqrt();
        assert!((half - 69.19).abs() < 0.01);
        assert!(SVG.contains(&format!("M200 {}A78 78 0 0 1 200 {}", n2(150.0 - half), n2(150.0 + half))));
    }

    #[test]
    fn circles_overlap_at_x_200() {
        assert!(SVG.contains("<circle class=\\"math-sets-venn__a\\" cx=\\"164\\" cy=\\"150\\" r=\\"78\\"/>"));
        assert!(SVG.contains("<circle class=\\"math-sets-venn__b\\" cx=\\"236\\" cy=\\"150\\" r=\\"78\\"/>"));
    }

    #[test]
    fn glyphs_label_the_sets() {
        assert!(SVG.contains("translate(116,138) scale(0.3)"), "A");
        assert!(SVG.contains("translate(262,138) scale(0.3)"), "B");
        assert!(SVG.contains("M26 72L26 44C26 22 74 22 74 44L74 72"), "the intersection glyph path");
        assert!(SVG.contains("M26 28L26 56C26 78 74 78 74 56L74 28"), "the union glyph path");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });
}
