// States: items 28–30 (see MATH-PACK.md) — exam success, timer challenge, correct answer.
import { glyph, num, num2 } from './lib.mjs';
import { baseCss, mathSvg } from './common.mjs';

const RUST_FMT = `
    #[allow(dead_code)]
    fn n(v: f32) -> String {
        let r = (v * 10.0).round() / 10.0;
        if (r - r.round()).abs() < 0.05 { format!("{}", r.round() as i64) } else { format!("{r}") }
    }
`;
const RUST_FMT2 = `
    #[allow(dead_code)]
    fn n2(v: f32) -> String {
        let r = (v * 100.0).round() / 100.0;
        if (r - r.round()).abs() < 0.005 { format!("{}", r.round() as i64) } else {
            let t = format!("{r:.2}");
            t.trim_end_matches('0').trim_end_matches('.').to_string()
        }
    }
`;

function starPath(cx, cy, R, r) {
  let out = '';
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? R : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    out += `${i === 0 ? 'M' : 'L'}${num2(cx + rad * Math.cos(a))} ${num2(cy + rad * Math.sin(a))}`;
  }
  return `${out}Z`;
}

export function registerStates(item) {
  // ------------------------------------------------------------- 28
  item('exam-success', {
    notes: [
      '// Scene: student cheering with raised arms beside a starred A+ paper; confetti everywhere.',
    ],
    svg: (() => {
      const name = 'exam-success';
      const confetti = [
        `<rect class="${name}__conf" x="60" y="70" width="10" height="16" rx="4" transform="rotate(20 65 78)"/>`,
        `<rect class="${name}__conf" x="100" y="46" width="10" height="16" rx="4" transform="rotate(-15 105 54)"/>`,
        `<rect class="${name}__conf" x="330" y="60" width="10" height="16" rx="4" transform="rotate(10 335 68)"/>`,
        `<rect class="${name}__conf" x="348" y="120" width="10" height="16" rx="4" transform="rotate(-25 353 128)"/>`,
        `<rect class="${name}__conf" x="66" y="146" width="10" height="16" rx="4" transform="rotate(40 71 154)"/>`,
        `<rect class="${name}__conf" x="318" y="218" width="10" height="16" rx="4" transform="rotate(15 323 226)"/>`,
        `<rect class="${name}__conf" x="56" y="226" width="10" height="16" rx="4" transform="rotate(-30 61 234)"/>`,
        `<circle class="${name}__conf" cx="130" cy="58" r="5"/>`,
        `<circle class="${name}__conf" cx="308" cy="88" r="5"/>`,
        `<circle class="${name}__conf" cx="356" cy="180" r="5"/>`,
        `<path class="${name}__conf" d="M45 110L57 104L55 118Z"/>`,
      ].join('');
      const css = baseCss(name, {
        extra:
          `.${name}__shirt{fill:var(--pipsy-secondary,#6C8CFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__eye{fill:none;stroke:var(--_ink);stroke-width:3.5;stroke-linecap:round}` +
          `.${name}__blush{fill:var(--pipsy-accent,#FFC857);opacity:0.45;stroke:none}` +
          `.${name}__mmouth{fill:var(--_ink);stroke:none}` +
          `.${name}__shadow{fill:var(--_ink);opacity:0.10;stroke:none}` +
          `.${name}__paper{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__conf{fill:var(--pipsy-mint,#7DD8B0);stroke:none}` +
          `.${name}__star{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;stroke-linejoin:round}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<ellipse class="${name}__shadow" cx="150" cy="272" rx="112" ry="12"/>
<ellipse class="${name}__skin" cx="86" cy="214" rx="14" ry="36" transform="rotate(35 86 214)"/>
<ellipse class="${name}__skin" cx="214" cy="190" rx="14" ry="36" transform="rotate(-35 214 190)"/>
<path class="${name}__shirt" d="M96 268L96 226C96 208 110 198 130 198L170 198C190 198 204 208 204 226L204 268Z"/>
<circle class="${name}__hair" cx="150" cy="120" r="50"/>
<circle class="${name}__skin" cx="150" cy="132" r="44"/>
<path class="${name}__eye" d="M127 130Q134 123 141 130"/>
<path class="${name}__eye" d="M159 130Q166 123 173 130"/>
<circle class="${name}__blush" cx="118" cy="144" r="9"/>
<circle class="${name}__blush" cx="182" cy="144" r="9"/>
<ellipse class="${name}__mmouth" cx="150" cy="154" rx="8" ry="10"/>
<rect class="${name}__paper" x="236" y="108" width="88" height="112" rx="10"/>
<path class="${name}__star" d="${starPath(280, 138, 16, 7)}"/>
<g class="${name}__glyph">${glyph('A', 260, 160, 38)}</g>
<g class="${name}__glyph">${glyph('+', 296, 170, 22)}</g>
<path class="${name}__ink" d="M252 196L308 196M252 208L286 208" stroke-width="3"/>
<circle class="${name}__skin" cx="244" cy="172" r="13"/>
${confetti}
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Student celebrating an A plus exam paper with confetti', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn paper_shows_a_star_and_a_plus() {
        assert!(SVG.contains("<rect class=\\"exam-success__paper\\" x=\\"236\\" y=\\"108\\" width=\\"88\\" height=\\"112\\" rx=\\"10\\"/>"));
        assert!(SVG.contains("M280 122L284.11 132.34"), "star top-right point");
        assert!(SVG.contains("translate(260,160) scale(0.38)"), "the A glyph");
        assert!(SVG.contains("translate(296,170) scale(0.22)"), "the + glyph");
    }

    #[test]
    fn arms_are_raised_in_celebration() {
        assert!(SVG.contains("rotate(35 86 214)"), "left arm up");
        assert!(SVG.contains("rotate(-35 214 190)"), "right arm up");
    }

    #[test]
    fn eyes_are_happy_arcs_with_an_open_mouth() {
        assert!(SVG.contains("M127 130Q134 123 141 130"), "left happy eye");
        assert!(SVG.contains("<ellipse class=\\"exam-success__mmouth\\" cx=\\"150\\" cy=\\"154\\" rx=\\"8\\" ry=\\"10\\"/>"));
    }

    #[test]
    fn confetti_scatters_eleven_pieces() {
        assert_eq!(SVG.matches("class=\\"exam-success__conf\\"").count(), 11);
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });

  // ------------------------------------------------------------- 29
  item('timer-challenge', {
    notes: [
      '// Scene: stopwatch face with 12 ticks; the ring drains while the hand sweeps one full turn per 6s.',
    ],
    svg: (() => {
      const name = 'timer-challenge';
      const C = 2 * Math.PI * 70;
      let ticks = '';
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI) / 6;
        const x0 = 100 + 62 * Math.sin(a);
        const y0 = 100 - 62 * Math.cos(a);
        const x1 = 100 + 68 * Math.sin(a);
        const y1 = 100 - 68 * Math.cos(a);
        ticks += `<path class="${name}__tick" d="M${num2(x0)} ${num2(y0)}L${num2(x1)} ${num2(y1)}"/>`;
      }
      const css = baseCss(name, {
        extra:
          `.${name}__face{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4}` +
          `.${name}__tick{fill:none;stroke:var(--_ink);stroke-width:3;stroke-linecap:round}` +
          `.${name}__ring{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:8;stroke-linecap:round;stroke-dasharray:${num2(C)};animation:${name}__drain 6s linear infinite}` +
          `.${name}__hand{transform-origin:100px 100px;transform-box:view-box;animation:${name}__sweep 6s linear infinite}` +
          `@keyframes ${name}__drain{0%{stroke-dashoffset:0}100%{stroke-dashoffset:${num2(C)}}}` +
          `@keyframes ${name}__sweep{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__ring{animation:none;stroke-dashoffset:${num2(C / 3)}}.${name}__hand{animation:none;transform:rotate(120deg)}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<circle class="${name}__face" cx="100" cy="100" r="74"/>
${ticks}
<path class="${name}__ring" d="M100 30A70 70 0 1 1 100 170A70 70 0 1 1 100 30"/>
<g class="${name}__hand">
<path class="${name}__ink" d="M100 100L100 40" stroke-width="5"/>
<circle class="${name}__dot" cx="100" cy="100" r="7"/>
</g>
<circle class="${name}__ink" cx="100" cy="26" r="5"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'Stopwatch draining one full turn in six seconds', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}${RUST_FMT2}
    #[test]
    fn ring_matches_the_face_circumference() {
        let c: f32 = 2.0 * std::f32::consts::PI * 70.0;
        assert!(SVG.contains(&format!("stroke-dasharray:{}", n2(c))), "dasharray = 2 pi r");
        assert!(SVG.contains("M100 30A70 70 0 1 1 100 170A70 70 0 1 1 100 30"), "full-circle path");
    }

    #[test]
    fn twelve_ticks_mark_the_minutes() {
        assert_eq!(SVG.matches("<path class=\\"timer-challenge__tick\\"").count(), 12);
    }

    #[test]
    fn drain_and_sweep_share_the_period() {
        assert!(SVG.contains("@keyframes timer-challenge__drain{0%{stroke-dashoffset:0}100%{stroke-dashoffset:439.82}}"));
        assert!(SVG.contains("@keyframes timer-challenge__sweep{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}"));
        assert!(SVG.contains("timer-challenge__drain 6s linear infinite"));
        assert!(SVG.contains("timer-challenge__sweep 6s linear infinite"));
    }

    #[test]
    fn reduced_motion_shows_one_third_spent() {
        let c: f32 = 2.0 * std::f32::consts::PI * 70.0 / 3.0;
        assert!(SVG.contains(&format!(".timer-challenge__ring{{animation:none;stroke-dashoffset:{}}}", n2(c))));
        assert!(SVG.contains(".timer-challenge__hand{animation:none;transform:rotate(120deg)}"));
    }
}
`,
  });

  // ------------------------------------------------------------- 30
  item('correct-answer', {
    notes: [
      '// Scene: mint halo with a primary check drawing itself in while rays pop and stars twinkle.',
    ],
    svg: (() => {
      const name = 'correct-answer';
      const cx = 200;
      const cy = 150;
      let rays = '';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * 2 * Math.PI;
        const x0 = cx + 104 * Math.cos(a);
        const y0 = cy + 104 * Math.sin(a);
        const x1 = cx + 124 * Math.cos(a);
        const y1 = cy + 124 * Math.sin(a);
        rays += `<path class="${name}__ray" d="M${num2(x0)} ${num2(y0)}L${num2(x1)} ${num2(y1)}"/>`;
      }
      const css = baseCss(name, {
        extra:
          `.${name}__halo{fill:var(--pipsy-mint,#7DD8B0);opacity:0.3;stroke:var(--pipsy-mint,#7DD8B0);stroke-width:5}` +
          `.${name}__check{fill:none;stroke:var(--pipsy-primary,#FF8A5B);stroke-width:16;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:144;animation:${name}__draw 4s ease-in-out infinite}` +
          `.${name}__ray{fill:none;stroke:var(--pipsy-accent,#FFC857);stroke-width:5;stroke-linecap:round;opacity:0;transform-origin:${cx}px ${cy}px;transform-box:view-box;animation:${name}__pop 4s ease-in-out infinite}` +
          `.${name}__star{fill:var(--pipsy-accent,#FFC857);stroke:none;animation:${name}__twinkle 4s ease-in-out infinite}` +
          `@keyframes ${name}__draw{0%{stroke-dashoffset:144;opacity:0}12%{opacity:1}30%{stroke-dashoffset:0}78%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}` +
          `@keyframes ${name}__pop{0%,20%{opacity:0;transform:scale(0.85)}40%,78%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1)}}` +
          `@keyframes ${name}__twinkle{0%,20%{opacity:0.15}40%,78%{opacity:1}100%{opacity:0.15}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__check{animation:none;stroke-dashoffset:0;opacity:1}.${name}__ray{animation:none;opacity:1;transform:none}.${name}__star{animation:none;opacity:1}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<circle class="${name}__halo" cx="200" cy="150" r="92"/>
<g class="${name}__rays">${rays}</g>
<path class="${name}__check" d="M156 152L190 186L250 112"/>
<path class="${name}__star" d="${starPath(90, 80, 14, 6)}"/>
<path class="${name}__star" d="${starPath(316, 210, 12, 5)}"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Check mark drawing itself in with a burst of rays', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn check_draws_with_a_length_matched_dash() {
        // seg1 = sqrt(34^2+34^2) = 48.08, seg2 = sqrt(60^2+74^2) = 95.25 -> 144 rounded up.
        let len = (34.0f32 * 34.0 + 34.0 * 34.0).sqrt() + (60.0f32 * 60.0 + 74.0 * 74.0).sqrt();
        assert!(len < 144.0 && len > 140.0, "dasharray 144 covers the polyline");
        assert!(SVG.contains("stroke-dasharray:144"));
        assert!(SVG.contains("@keyframes correct-answer__draw{0%{stroke-dashoffset:144;opacity:0}12%{opacity:1}30%{stroke-dashoffset:0}"));
        assert!(SVG.contains("M156 152L190 186L250 112"), "the check polyline");
    }

    #[test]
    fn eight_rays_pop_around_the_halo() {
        let rays = SVG.split("__rays\\">").nth(1).unwrap().split("</g>").next().unwrap();
        assert_eq!(rays.matches("<path").count(), 8);
        assert!(SVG.contains("<circle class=\\"correct-answer__halo\\" cx=\\"200\\" cy=\\"150\\" r=\\"92\\"/>"));
        assert!(SVG.contains("transform-origin:200px 150px"));
    }

    #[test]
    fn stars_twinkle_on_the_same_clock() {
        assert!(SVG.contains("@keyframes correct-answer__twinkle{0%,20%{opacity:0.15}40%,78%{opacity:1}100%{opacity:0.15}}"));
        assert!(SVG.contains("M90 66L93.53 75.15"), "left star path");
    }

    #[test]
    fn reduced_motion_shows_the_full_check() {
        assert!(SVG.contains(".correct-answer__check{animation:none;stroke-dashoffset:0;opacity:1}"));
        assert!(SVG.contains(".correct-answer__ray{animation:none;opacity:1;transform:none}"));
        assert!(SVG.contains(".correct-answer__star{animation:none;opacity:1}"));
    }
}
`,
  });
}
