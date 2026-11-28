// Characters: items 01–07 (see MATH-PACK.md) — Pipsy the robot mascot and the student.
import { glyph, glyphsRun, mascotCss, mascotBody, mascotAntenna, mascotEyes, mascotSmile, mascotMouthO, mascotBlush, mascotFeet, mascotArm, num, num2 } from './lib.mjs';
import { baseCss, mathSvg } from './common.mjs';

const RUST_FMT = `
    #[allow(dead_code)]
    fn n(v: f32) -> String {
        let r = (v * 10.0).round() / 10.0;
        if (r - r.round()).abs() < 0.05 { format!("{}", r.round() as i64) } else { format!("{r}") }
    }
    #[allow(dead_code)]
    fn n2(v: f32) -> String {
        let r = (v * 100.0).round() / 100.0;
        if (r - r.round()).abs() < 0.005 { format!("{}", r.round() as i64) } else {
            let t = format!("{r:.2}");
            t.trim_end_matches('0').trim_end_matches('.').to_string()
        }
    }
`;

// Assemble the Pipsy robot from crates/pipsy/src/mascot/mod.rs geometry.
function pipsy({ name, cx, cy, s, w = 4, eyeDx = 0, eyeDy = 0, mouth = 'smile', armL = null, armR = null }) {
  const parts = [];
  parts.push(`<ellipse class="${name}__mshadow" cx="${num(cx)}" cy="${num2(cy + 178 * s)}" rx="${num2(112 * s)}" ry="${num2(14 * s)}"/>`);
  parts.push(mascotFeet(name, cx, cy, s, w));
  if (armL) parts.push(mascotArm(name, cx, cy, s, w, 'left', armL.dx, armL.dy, armL.degrees));
  if (armR) parts.push(mascotArm(name, cx, cy, s, w, 'right', armR.dx, armR.dy, armR.degrees));
  parts.push(mascotBody(name, cx, cy, s, w));
  parts.push(`<g class="${name}__ant">${mascotAntenna(name, cx, cy, s, w)}</g>`);
  parts.push(mascotBlush(name, cx, cy, s));
  parts.push(mascotEyes(name, cx, cy, s, eyeDx, eyeDy));
  parts.push(mouth === 'o' ? mascotMouthO(name, cx, cy, s) : mascotSmile(name, cy === undefined ? cx : cx, cy, s, w));
  return parts.join('');
}

/** Mascot class CSS for an item using pipsy() with stroke width `w`. */
function pipsyCss(name, w = 4) {
  return mascotCss(name, w);
}

// Student bust shared by items 06 and 07.
function studentBust({ name, cx, cy, s, w = 4, mouth = 'line' }) {
  const parts = [];
  parts.push(`<circle class="${name}__hair" cx="${num(cx)}" cy="${num2(cy - 9 * s)}" r="${num2(47 * s)}"/>`);
  parts.push(`<circle class="${name}__skin" cx="${num(cx)}" cy="${num2(cy + 2 * s)}" r="${num2(42 * s)}"/>`);
  for (const sign of [-1, 1]) {
    const ex = cx + sign * 16 * s;
    parts.push(`<circle class="${name}__eye" cx="${num(ex)}" cy="${num2(cy + 2 * s)}" r="${num2(5.5 * s)}"/>`);
    parts.push(`<circle class="${name}__eyeHL" cx="${num(ex - 2 * s)}" cy="${num2(cy - 1 * s)}" r="${num2(2 * s)}"/>`);
    parts.push(`<circle class="${name}__blush" cx="${num(cx + sign * 30 * s)}" cy="${num2(cy + 14 * s)}" r="${num2(8 * s)}"/>`);
  }
  if (mouth === 'line') {
    parts.push(`<path class="${name}__ink" d="M${num(cx - 10 * s)} ${num2(cy + 22 * s)}Q${num(cx)} ${num2(cy + 28 * s)} ${num(cx + 10 * s)} ${num2(cy + 22 * s)}" stroke-width="${num2(3 * s)}"/>`);
  } else {
    parts.push(`<ellipse class="${name}__mouthO" cx="${num(cx)}" cy="${num2(cy + 24 * s)}" rx="${num2(5 * s)}" ry="${num2(7 * s)}"/>`);
  }
  return parts.join('');
}

export function registerCharacters(item) {
  // ------------------------------------------------------------- 01
  item('pipsy-thinking', {
    notes: [
      '// Scene: Pipsy close-up looking up at a thought bubble holding a question mark.',
    ],
    svg: (() => {
      const name = 'pipsy-thinking';
      const css = baseCss(name, {
        extra:
          pipsyCss(name) +
          `.${name}__bubble{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<g class="${name}__mascot">${pipsy({ name, cx: 92, cy: 118, s: 0.38, eyeDx: -8, eyeDy: -9, armL: { dx: 52, dy: 26, degrees: 40 } })}</g>
<path class="${name}__bubble" d="M138 118C126 118 118 110 118 100C118 90 126 82 138 82C142 74 152 68 164 68C180 68 192 80 192 96C192 112 180 124 164 124C156 124 148 122 138 118Z"/>
<path class="${name}__bubble" d="M124 130C120 130 118 127 118 124C118 121 120 119 124 119C128 119 130 121 130 124C130 127 128 130 124 130Z"/>
<circle class="${name}__bubble" cx="112" cy="140" r="5"/>
<g class="${name}__glyph">${glyph('?', 148, 82, 30)}</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'Pipsy thinking with a question bubble', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn mascot_uses_shared_geometry() {
        assert!(SVG.contains("cx=\\"92\\" cy=\\"118\\" rx=\\"56.24\\" ry=\\"60.04\\""), "body ellipse at 0.38 scale");
        assert!(SVG.contains("r=\\"5.32\\""), "antenna ball 16 * 0.38 + eyes at 14 * 0.38");
        assert!(SVG.matches("cx=\\"119.36\\"").count() >= 1, "blush at cx + 72 * s");
    }

    #[test]
    fn thought_bubble_holds_a_question() {
        assert!(SVG.contains("C180 68 192 80 192 96"), "cloud lobe");
        assert!(SVG.contains("translate(148,82) scale(0.3)"), "question glyph");
        assert!(SVG.contains("cx=\\"112\\" cy=\\"140\\" r=\\"5\\""), "bubble trail dot");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
        assert!(!SVG.contains("animation"));
    }
}
`,
  });

  // ------------------------------------------------------------- 02
  item('pipsy-calculating', {
    notes: [
      '// Scene: Pipsy studying a floating scratchpad of 2+2; antenna pulses while the pad bobs.',
    ],
    svg: (() => {
      const name = 'pipsy-calculating';
      const css = baseCss(name, {
        extra:
          pipsyCss(name) +
          `.${name}__pad{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__padg{animation:${name}__bob 4s ease-in-out infinite}` +
          `.${name}__ant{animation:${name}__glow 4s ease-in-out infinite}` +
          `@keyframes ${name}__bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-7px)}}` +
          `@keyframes ${name}__glow{0%,100%{opacity:0.45}50%{opacity:1}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__padg,.${name}__ant{animation:none;opacity:1;transform:none}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<g class="${name}__mascot">${pipsy({ name, cx: 100, cy: 126, s: 0.38, eyeDx: 6, eyeDy: -6 })}</g>
<g class="${name}__padg">
<rect class="${name}__pad" x="104" y="34" width="76" height="56" rx="12"/>
<g class="${name}__glyph">${glyph('2', 116, 46, 26)}</g>
<g class="${name}__glyph">${glyph('+', 134, 50, 22)}</g>
<g class="${name}__glyph">${glyph('2', 150, 46, 26)}</g>
<path class="${name}__ink" d="M114 76L168 76" stroke-width="3"/>
<g class="${name}__glyph">${glyph('?', 154, 62, 16)}</g>
</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'Pipsy calculating on a floating scratchpad', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn scratchpad_shows_two_plus_two() {
        assert!(SVG.contains("<rect class=\\"pipsy-calculating__pad\\" x=\\"104\\" y=\\"34\\" width=\\"76\\" height=\\"56\\" rx=\\"12\\"/>"));
        assert!(SVG.contains("translate(116,46) scale(0.26)"), "first 2");
        assert!(SVG.contains("translate(134,50) scale(0.22)"), "plus");
        assert!(SVG.contains("translate(150,46) scale(0.26)"), "second 2");
    }

    #[test]
    fn pad_bobs_and_antenna_glows() {
        assert!(SVG.contains("@keyframes pipsy-calculating__bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-7px)}}"));
        assert!(SVG.contains("@keyframes pipsy-calculating__glow{0%,100%{opacity:0.45}50%{opacity:1}}"));
        assert!(SVG.contains(".pipsy-calculating__padg{animation:pipsy-calculating__bob 4s ease-in-out infinite}"));
    }

    #[test]
    fn reduced_motion_freezes_the_scene() {
        assert!(SVG.contains(".pipsy-calculating__padg,.pipsy-calculating__ant{animation:none;opacity:1;transform:none}"));
    }
}
`,
  });

  // ------------------------------------------------------------- 03
  item('pipsy-eureka', {
    notes: [
      '// Scene: Pipsy with both arms up, mouth open, rays bursting around the antenna, exclamation above.',
    ],
    svg: (() => {
      const name = 'pipsy-eureka';
      const cx = 100;
      const cy = 122;
      const s = 0.38;
      const ballY = cy - (158 + 32 + 18 + 16) * s;
      let rays = '';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * 2 * Math.PI;
        const x0 = cx + 26 * s * Math.cos(a);
        const y0 = ballY + 26 * s * Math.sin(a);
        const x1 = cx + 46 * s * Math.cos(a);
        const y1 = ballY + 46 * s * Math.sin(a);
        rays += `<path d="M${num2(x0)} ${num2(y0)}L${num2(x1)} ${num2(y1)}"/>`;
      }
      const css = baseCss(name, {
        extra:
          pipsyCss(name) +
          `.${name}__rays{fill:none;stroke:var(--pipsy-accent,#FFC857);stroke-width:4;stroke-linecap:round;opacity:1;transform-origin:${num(cx)}px ${num2(ballY)}px;transform-box:view-box;animation:${name}__pop 3s ease-in-out infinite}` +
          `.${name}__bang{animation:${name}__bob 3s ease-in-out infinite}` +
          `.${name}__ant{animation:${name}__glow 3s ease-in-out infinite}` +
          `@keyframes ${name}__pop{0%{opacity:0.35;transform:scale(0.8)}30%,70%{opacity:1;transform:scale(1)}100%{opacity:0.35;transform:scale(0.8)}}` +
          `@keyframes ${name}__bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-6px)}}` +
          `@keyframes ${name}__glow{0%,100%{opacity:0.6}50%{opacity:1}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__rays,.${name}__bang,.${name}__ant{animation:none;opacity:1;transform:none}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<g class="${name}__mascot">${pipsy({ name, cx, cy, s, mouth: 'o', eyeDy: 4, armL: { dx: 52, dy: 18, degrees: 165 }, armR: { dx: 52, dy: 18, degrees: 165 } })}</g>
<g class="${name}__rays">${rays}</g>
<g class="${name}__bang"><g class="${name}__glyph">${glyph('!', 142, 36, 34)}</g></g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'Pipsy shouting eureka with a burst of rays', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn arms_are_raised_and_mouth_is_open() {
        assert!(SVG.matches("rotate(").count() == 2, "both arms rotated up");
        assert!(SVG.contains("ry=\\"4.56\\""), "mouth O at 12 * 0.38");
    }

    #[test]
    fn rays_surround_the_antenna_ball() {
        let ball_y = 122.0 - (158.0 + 32.0 + 18.0 + 16.0) * 0.38;
        assert!(SVG.contains(&format!("transform-origin:100px {}", n2(ball_y))), "ray origin at the ball");
        let rays = SVG.split("__rays\\">").nth(1).unwrap().split("</g>").next().unwrap();
        assert_eq!(rays.matches("<path").count(), 8, "eight ray spokes");
        assert!(SVG.contains("translate(142,36) scale(0.34)"), "exclamation glyph");
    }

    #[test]
    fn burst_pops_and_reduced_motion_is_static() {
        assert!(SVG.contains("@keyframes pipsy-eureka__pop{0%{opacity:0.35;transform:scale(0.8)}"));
        assert!(SVG.contains(".pipsy-eureka__rays,.pipsy-eureka__bang,.pipsy-eureka__ant{animation:none;opacity:1;transform:none}"));
    }
}
`,
  });

  // ------------------------------------------------------------- 04
  item('pipsy-confused', {
    notes: [
      '// Scene: Pipsy tilted with a wavy mouth, sweat drop, two floating question marks and a scribble.',
    ],
    svg: (() => {
      const name = 'pipsy-confused';
      const css = baseCss(name, {
        extra:
          pipsyCss(name) +
          `.${name}__mascot{transform:rotate(-7deg 100 122)}` +
          `.${name}__wave{fill:none;stroke:var(--_ink);stroke-width:4;stroke-linecap:round}` +
          `.${name}__drop{fill:var(--pipsy-mint,#7DD8B0);stroke:var(--_ink);stroke-width:3}` +
          `.${name}__scribble{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:3.5;stroke-linecap:round}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="184" height="184" rx="24"/>
<g class="${name}__mascot">
${pipsy({ name, cx: 96, cy: 126, s: 0.38, eyeDx: -5, eyeDy: -4 })}
<path class="${name}__wave" d="M80 148Q88 142 96 148Q104 154 112 148"/>
</g>
<path class="${name}__drop" d="M148 96C148 96 156 108 156 114C156 120 152 124 148 124C144 124 140 120 140 114C140 108 148 96 148 96Z"/>
<path class="${name}__scribble" d="M36 74C42 66 50 66 54 72C58 78 66 78 70 70C74 62 82 62 86 68"/>
<g class="${name}__glyph">${glyph('?', 148, 130, 26)}</g>
<g class="${name}__glyph">${glyph('?', 170, 152, 18)}</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 200 200', title: 'Pipsy puzzled with question marks and a scribble', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn mascot_is_tilted_with_a_wavy_mouth() {
        assert!(SVG.contains("rotate(-7deg 100 122)"));
        assert!(SVG.contains("M80 148Q88 142 96 148Q104 154 112 148"), "wavy mouth");
    }

    #[test]
    fn question_marks_float_at_two_sizes() {
        assert!(SVG.contains("translate(148,130) scale(0.26)"));
        assert!(SVG.contains("translate(170,152) scale(0.18)"));
    }

    #[test]
    fn sweat_drop_and_scribble_are_drawn() {
        assert!(SVG.contains("C156 120 152 124 148 124"), "mint drop");
        assert!(SVG.contains("M36 74C42 66 50 66 54 72"), "scribble");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });

  // ------------------------------------------------------------- 05
  item('pipsy-teaching', {
    notes: [
      '// Scene: Pipsy points at a whiteboard with a parabola and the caption y=x².',
    ],
    svg: (() => {
      const name = 'pipsy-teaching';
      const vertexY = 190;
      const parab = (sx) => vertexY - ((sx - 150) ** 2) / 95;
      let curvePath = '';
      for (let i = 0; i <= 40; i += 1) {
        const sx = 78 + (222 - 78) * (i / 40);
        curvePath += `${i === 0 ? 'M' : 'L'}${num(sx)} ${num(parab(sx))}`;
      }
      const css = baseCss(name, {
        extra:
          pipsyCss(name) +
          `.${name}__board{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4.5;stroke-linejoin:round}` +
          `.${name}__leg{fill:none;stroke:var(--_ink);stroke-width:5;stroke-linecap:round}` +
          `.${name}__stick{fill:none;stroke:var(--pipsy-secondary,#6C8CFF);stroke-width:5;stroke-linecap:round}` +
          `.${name}__shadow{fill:var(--_ink);opacity:0.10;stroke:none}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<ellipse class="${name}__shadow" cx="150" cy="266" rx="130" ry="12"/>
<rect class="${name}__board" x="36" y="52" width="228" height="152" rx="16"/>
<path class="${name}__leg" d="M60 204L60 262M240 204L240 262"/>
<path class="${name}__curve" d="${curvePath}"/>
<circle class="${name}__dot" cx="150" cy="190" r="7"/>
<g class="${name}__glyph">${glyphsRun('y=x²', 96, 74, 28)}</g>
<g class="${name}__mascot">${pipsy({ name, cx: 316, cy: 158, s: 0.42, eyeDx: -10, eyeDy: -4, armL: { dx: 52, dy: 24, degrees: 55 } })}</g>
<path class="${name}__stick" d="M258 132L224 156"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Pipsy teaching a parabola at the board', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;
${RUST_FMT}
    #[test]
    fn parabola_vertex_touches_the_dot() {
        assert!(SVG.contains("L150 190"), "curve passes through the vertex");
        assert!(SVG.contains("<circle class=\\"pipsy-teaching__dot\\" cx=\\"150\\" cy=\\"190\\" r=\\"7\\"/>"));
        let edge = 190.0 - ((222.0 - 150.0) * (222.0 - 150.0)) / 95.0;
        assert!(SVG.contains(&format!("{} {}", n(222.0), n(edge))), "right arm of the parabola");
    }

    #[test]
    fn board_caption_reads_y_x_squared() {
        assert!(SVG.contains("translate(96,74) scale(0.28)"), "y of the caption");
        assert!(SVG.contains("translate(152,74) scale(0.28)"), "x of the caption");
        assert!(SVG.contains("translate(180,74) scale(0.28)"), "² of the caption");
    }

    #[test]
    fn pipsy_points_at_the_board() {
        assert!(SVG.contains("rotate(-55 294.16 168.08"), "left arm rotated toward the board");
        assert!(SVG.contains("M258 132L224 156"), "pointer stick");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });

  // ------------------------------------------------------------- 06
  item('student-thinking', {
    notes: [
      '// Scene: student at a desk, hand at chin, thought bubble with a lightbulb over head.',
    ],
    svg: (() => {
      const name = 'student-thinking';
      const css = baseCss(name, {
        extra:
          `.${name}__shirt{fill:var(--pipsy-secondary,#6C8CFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__eye{fill:var(--_ink);stroke:none}` +
          `.${name}__eyeHL{fill:var(--pipsy-white,#FFFFFF);stroke:none}` +
          `.${name}__blush{fill:var(--pipsy-accent,#FFC857);opacity:0.45;stroke:none}` +
          `.${name}__desk{fill:var(--pipsy-primary,#FF8A5B);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__leg{fill:none;stroke:var(--_ink);stroke-width:5;stroke-linecap:round}` +
          `.${name}__bubble{fill:var(--pipsy-white,#FFFFFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__bulb{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3.5;stroke-linejoin:round}` +
          `.${name}__bulbfill{fill:var(--pipsy-white,#FFFFFF);stroke:none}` +
          `.${name}__ray{fill:none;stroke:var(--pipsy-accent,#FFC857);stroke-width:3.5;stroke-linecap:round}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<g class="${name}__student">
<circle class="${name}__hair" cx="150" cy="106" r="47"/>
<circle class="${name}__skin" cx="150" cy="116" r="42"/>
<circle class="${name}__eye" cx="134" cy="118" r="5.5"/>
<circle class="${name}__eyeHL" cx="132" cy="115" r="2"/>
<circle class="${name}__eye" cx="166" cy="118" r="5.5"/>
<circle class="${name}__eyeHL" cx="164" cy="115" r="2"/>
<circle class="${name}__blush" cx="120" cy="130" r="8"/>
<circle class="${name}__blush" cx="180" cy="130" r="8"/>
<path class="${name}__ink" d="M144 140Q150 145 156 140" stroke-width="3"/>
<path class="${name}__skin" d="M118 150C126 144 140 148 144 160C146 168 138 174 130 170C120 166 112 156 118 150Z"/>
<path class="${name}__shirt" d="M116 176C116 168 124 162 136 162L170 162C184 162 192 170 192 182L192 236L116 236Z"/>
</g>
<path class="${name}__leg" d="M92 236L92 274M308 236L308 274"/>
<rect class="${name}__desk" x="72" y="228" width="256" height="14" rx="7"/>
<rect class="${name}__paper" x="196" y="200" width="80" height="24" rx="6"/>
<path class="${name}__ink" d="M206 212L232 212M240 212L262 212" stroke-width="3"/>
<circle class="${name}__bubble" cx="228" cy="196" r="6"/>
<circle class="${name}__bubble" cx="248" cy="176" r="9"/>
<path class="${name}__bubble" d="M268 164C258 164 252 156 252 148C252 138 260 132 270 132C274 122 284 116 296 116C314 116 328 130 328 148C328 166 314 178 296 178C286 178 276 172 268 164Z"/>
<g class="${name}__bulb"><circle cx="292" cy="144" r="15"/>
<path class="${name}__bulbfill" d="M286 152L298 152L298 158C298 161 286 161 286 158Z"/>
<path class="${name}__ink" d="M288 162L296 162" stroke-width="3"/></g>
<path class="${name}__ray" d="M270 128L264 120M292 122L292 112M312 128L318 120"/>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Student pondering at a desk with a lightbulb bubble', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn student_has_hair_behind_face() {
        assert!(SVG.contains("<circle class=\\"student-thinking__hair\\" cx=\\"150\\" cy=\\"106\\" r=\\"47\\"/>"), "hair drawn first");
        assert!(SVG.contains("<circle class=\\"student-thinking__skin\\" cx=\\"150\\" cy=\\"116\\" r=\\"42\\"/>"), "face overlaps hair");
        assert!(SVG.contains("M118 150C126 144 140 148 144 160"), "hand at chin");
    }

    #[test]
    fn bubble_rises_toward_the_lightbulb() {
        assert!(SVG.contains("<circle class=\\"student-thinking__bubble\\" cx=\\"228\\" cy=\\"196\\" r=\\"6\\"/>"), "small trail near head");
        assert!(SVG.contains("<circle class=\\"student-thinking__bubble\\" cx=\\"248\\" cy=\\"176\\" r=\\"9\\"/>"), "mid trail");
        assert!(SVG.contains("C314 116 328 130 328 148"), "cloud");
    }

    #[test]
    fn lightbulb_is_drawn_with_rays() {
        assert!(SVG.contains("<circle cx=\\"292\\" cy=\\"144\\" r=\\"15\\"/>"), "bulb glass");
        assert!(SVG.contains("M292 122L292 112"), "top ray");
    }

    #[test]
    fn desk_spans_the_scene() {
        assert!(SVG.contains("<rect class=\\"student-thinking__desk\\" x=\\"72\\" y=\\"228\\" width=\\"256\\" height=\\"14\\" rx=\\"7\\"/>"));
        assert!(SVG.contains("M92 236L92 274"), "left leg");
    }

    #[test]
    fn static_art_has_no_animation() {
        assert!(!SVG.contains("@keyframes"));
    }
}
`,
  });

  // ------------------------------------------------------------- 07
  item('student-calculating', {
    notes: [
      '// Scene: student writing 2+2=4 on a sheet; pencil hand bobs while digits appear one by one.',
    ],
    svg: (() => {
      const name = 'student-calculating';
      const css = baseCss(name, {
        extra:
          `.${name}__shirt{fill:var(--pipsy-secondary,#6C8CFF);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__eye{fill:var(--_ink);stroke:none}` +
          `.${name}__eyeHL{fill:var(--pipsy-white,#FFFFFF);stroke:none}` +
          `.${name}__blush{fill:var(--pipsy-accent,#FFC857);opacity:0.45;stroke:none}` +
          `.${name}__desk{fill:var(--pipsy-primary,#FF8A5B);stroke:var(--_ink);stroke-width:4;stroke-linejoin:round}` +
          `.${name}__leg{fill:none;stroke:var(--_ink);stroke-width:5;stroke-linecap:round}` +
          `.${name}__pencil{fill:var(--pipsy-accent,#FFC857);stroke:var(--_ink);stroke-width:3;stroke-linejoin:round}` +
          `.${name}__penciltip{fill:var(--_ink);stroke:none}` +
          `.${name}__hand{animation:${name}__write 4s ease-in-out infinite;transform-origin:216px 250px;transform-box:view-box}` +
          `.${name}__d1{animation:${name}__show1 4s linear infinite}.${name}__d2{animation:${name}__show2 4s linear infinite}.${name}__d3{animation:${name}__show3 4s linear infinite}.${name}__d4{animation:${name}__show4 4s linear infinite}` +
          `@keyframes ${name}__write{0%,100%{transform:rotate(0deg)}25%{transform:rotate(-7deg)}75%{transform:rotate(6deg)}}` +
          `@keyframes ${name}__show1{0%,14%{opacity:0}15%,100%{opacity:1}}` +
          `@keyframes ${name}__show2{0%,34%{opacity:0}35%,100%{opacity:1}}` +
          `@keyframes ${name}__show3{0%,54%{opacity:0}55%,100%{opacity:1}}` +
          `@keyframes ${name}__show4{0%,74%{opacity:0}75%,100%{opacity:1}}` +
          `@media (prefers-reduced-motion:reduce){.${name}__hand{animation:none;transform:none}.${name}__d1,.${name}__d2,.${name}__d3,.${name}__d4{animation:none;opacity:1}}`,
      }) + `.${name}__glyph{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}`;
      const body = `<rect class="${name}__bg" x="8" y="8" width="384" height="284" rx="28"/>
<g class="${name}__student">
<circle class="${name}__hair" cx="128" cy="104" r="45"/>
<circle class="${name}__skin" cx="128" cy="114" r="40"/>
<circle class="${name}__eye" cx="114" cy="116" r="5"/>
<circle class="${name}__eyeHL" cx="112" cy="113" r="1.8"/>
<circle class="${name}__eye" cx="142" cy="116" r="5"/>
<circle class="${name}__eyeHL" cx="140" cy="113" r="1.8"/>
<circle class="${name}__blush" cx="100" cy="128" r="7.5"/>
<circle class="${name}__blush" cx="156" cy="128" r="7.5"/>
<path class="${name}__ink" d="M122 136Q128 141 134 136" stroke-width="3"/>
<path class="${name}__shirt" d="M96 168C96 160 104 154 116 154L148 154C160 154 168 162 168 174L168 236L96 236Z"/>
</g>
<path class="${name}__leg" d="M84 240L84 276M316 240L316 276"/>
<rect class="${name}__desk" x="64" y="232" width="272" height="14" rx="7"/>
<rect class="${name}__paper" x="176" y="196" width="150" height="42" rx="8"/>
<g class="${name}__d1"><g class="${name}__glyph">${glyph('2', 190, 204, 28)}</g></g>
<g class="${name}__d2"><g class="${name}__glyph">${glyph('+', 214, 208, 24)}</g></g>
<g class="${name}__d3"><g class="${name}__glyph">${glyph('2', 236, 204, 28)}</g></g>
<g class="${name}__d4"><g class="${name}__glyph">${glyph('=', 262, 208, 24)}</g><g class="${name}__glyph">${glyph('4', 284, 204, 28)}</g></g>
<g class="${name}__hand">
<ellipse class="${name}__skin" cx="240" cy="252" rx="20" ry="14"/>
<path class="${name}__pencil" d="M246 246L296 218L302 226L254 256Z"/>
<path class="${name}__penciltip" d="M296 218L302 226L306 216Z"/>
</g>
</svg>
`;
      return mathSvg({ name, viewbox: '0 0 400 300', title: 'Student writing two plus two equals four', css, body });
    })(),
    rustTests: `#[cfg(test)]
mod tests {
    use super::SVG;

    #[test]
    fn sheet_reads_two_plus_two_equals_four() {
        assert!(SVG.contains("<rect class=\\"student-calculating__paper\\" x=\\"176\\" y=\\"196\\" width=\\"150\\" height=\\"42\\" rx=\\"8\\"/>"));
        assert!(SVG.contains("translate(190,204) scale(0.28)"), "first 2");
        assert!(SVG.contains("translate(284,204) scale(0.28)"), "final 4");
    }

    #[test]
    fn digits_appear_staggered() {
        for (cls, on, off) in [("1", 15, 14), ("2", 35, 34), ("3", 55, 54), ("4", 75, 74)] {
            assert!(SVG.contains(&format!("@keyframes student-calculating__show{}{{0%,{}%{{opacity:0}}{}%,100%{{opacity:1}}}}", cls, off, on)), "stagger for {}", cls);
        }
    }

    #[test]
    fn hand_writes_with_pencil() {
        assert!(SVG.contains("transform-origin:216px 250px;transform-box:view-box"), "wrist pivot");
        assert!(SVG.contains("M246 246L296 218L302 226L254 256Z"), "pencil body");
        assert!(SVG.contains("@keyframes student-calculating__write{0%,100%{transform:rotate(0deg)}25%{transform:rotate(-7deg)}75%{transform:rotate(6deg)}}"));
    }

    #[test]
    fn reduced_motion_shows_the_answer() {
        assert!(SVG.contains(".student-calculating__d1,.student-calculating__d2,.student-calculating__d3,.student-calculating__d4{animation:none;opacity:1}"));
        assert!(SVG.contains(".student-calculating__hand{animation:none;transform:none}"));
    }
}
`,
  });
}
