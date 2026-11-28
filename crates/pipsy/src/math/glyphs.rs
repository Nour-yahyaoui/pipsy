//! Monoline math glyphs drawn as vector paths — no fonts, no `<text>`.
//!
//! The glyph geometry lives in `glyphs.table` (this file's single source of
//! truth, shared with `scripts/math/glyphs.mjs`): each entry defines one or
//! more path strokes inside a 0..100 unit box, y pointing down.
//!
//! [`glyph`] emits a `<g>` translated to `(x, y)` and scaled so the unit box
//! becomes `size` × `size` user units. Strokes inherit their color from the
//! surrounding group, stay rounded, and the stroke width is expressed in unit
//! space (16) so it renders as `0.16 × size` at any scale.
//!
//! ```
//! let g = pipsy::math::glyphs::glyph('π', 10.0, 20.0, 28.0);
//! assert!(g.starts_with("<g transform="));
//! assert!(g.contains("M22 34L78 34"));
//! assert!(!g.contains("<text"));
//! ```

/// Strokes per glyph, in a 0..100 unit box, as embedded at compile time.
pub const TABLE: &str = include_str!("glyphs.table");

/// Stroke width in unit-box space; renders as 0.07 × `size` on canvas
/// (about 2 px at the typical 28–30 unit glyph sizes).
pub const STROKE_UNITS: f32 = 7.0;

/// All characters with a glyph, sorted.
pub const CHARS: &[char] = &[
    '!', '(', ')', '+', ',', '-', '.', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '=', '?',
    'A', 'B', 'R', '²', '×', '÷', 'Σ', 'ε', 'θ', 'π', 'ℓ', '→', '√', '∞', '∩', '∪', '∫', '≤', '≥',
    'a', 'b', 'f', 'i', 'n', 'u', 'v', 'x', 'y', 'μ',
];

fn strokes(c: char) -> Option<&'static str> {
    for line in TABLE.lines() {
        if line.starts_with('#') || line.trim().is_empty() {
            continue;
        }
        let mut parts = line.split('|');
        let first = parts.next()?;
        if first.starts_with(c) && first.chars().count() == 1 {
            // Re-join without the char column; strokes are the remaining fields.
            let rest = &line[first.len() + 1..];
            return Some(rest);
        }
    }
    None
}

fn fmt(value: f32) -> String {
    let rounded = (value * 100.0).round() / 100.0;
    if (rounded - rounded.round()).abs() < 0.005 {
        format!("{}", rounded.round() as i64)
    } else {
        let text = format!("{rounded:.2}");
        text.trim_end_matches('0').trim_end_matches('.').to_string()
    }
}

/// Render one glyph as a `<g>` element whose unit box is placed at
/// `(x, y)` (top-left) and scaled to `size` × `size`. Strokes inherit the
/// parent's `stroke` color; the group sets `fill="none"` and rounded caps.
pub fn glyph(c: char, x: f32, y: f32, size: f32) -> String {
    let Some(spec) = strokes(c) else {
        return String::new();
    };
    let scale = size / 100.0;
    let mut out = format!(
        "<g transform=\"translate({}) scale({})\" fill=\"none\" stroke-width=\"{}\" stroke-linecap=\"round\" stroke-linejoin=\"round\">",
        fmt(x) + "," + &fmt(y),
        fmt(scale),
        fmt(STROKE_UNITS),
    );
    for d in spec.split('|') {
        out.push_str(&format!("<path d=\"{d}\"/>"));
    }
    out.push_str("</g>");
    out
}

/// Lay out a short sequence of glyphs (for example `"Re"`, `"3+4"`) left to
/// right with a one-box advance per character. Unknown characters are skipped.
pub fn glyphs(text: &str, x: f32, y: f32, size: f32) -> String {
    let mut out = String::new();
    let mut cursor = x;
    for c in text.chars() {
        let rendered = glyph(c, cursor, y, size);
        if !rendered.is_empty() {
            out.push_str(&rendered);
        }
        cursor += size;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    const REQUIRED: &str = "0123456789+-×÷=().,xynabifπΣ∫∞√θεℓ?!→≤≥²∩∪ABR";

    #[test]
    fn every_required_glyph_exists() {
        for c in REQUIRED.chars() {
            assert!(
                CHARS.contains(&c),
                "missing required glyph {c:?} (table has {:?})",
                CHARS.iter().collect::<Vec<_>>(),
            );
        }
    }

    #[test]
    fn table_entries_are_wellformed() {
        for line in TABLE.lines() {
            if line.starts_with('#') || line.trim().is_empty() {
                continue;
            }
            let mut parts = line.split('|');
            let column = parts.next().unwrap();
            assert_eq!(
                column.chars().count(),
                1,
                "char column must be one char: {line}"
            );
            let strokes: Vec<&str> = parts.collect();
            assert!(!strokes.is_empty(), "glyph needs strokes: {line}");
            for d in strokes {
                assert!(
                    d.starts_with('M') || d.starts_with('m'),
                    "stroke must move first: {d}"
                );
                assert!(
                    !d.contains('<') && !d.contains('>'),
                    "no markup in table: {d}"
                );
            }
        }
    }

    #[test]
    fn glyph_stays_inside_its_box() {
        let (x, y, size) = (40.0, 30.0, 28.0);
        for c in CHARS.iter() {
            let g = glyph(*c, x, y, size);
            assert!(
                g.contains(&format!("translate({x},{y})")),
                "glyph {c:?} origin"
            );
            assert!(!g.contains("<text"), "glyph {c:?} must not contain <text>");
            assert!(
                !g.contains("http"),
                "glyph {c:?} must not reference externals"
            );
        }
    }

    #[test]
    fn unknown_glyph_is_empty() {
        assert_eq!(glyph('Z', 0.0, 0.0, 24.0), "");
        assert_eq!(glyphs("Zz!", 0.0, 0.0, 24.0), glyphs("!", 48.0, 0.0, 24.0));
    }

    #[test]
    fn two_letter_helpers_lay_out_left_to_right() {
        let re = glyphs("Rn", 0.0, 0.0, 24.0);
        assert!(re.contains("translate(0,0)"));
        assert!(re.contains("translate(24,0)"));
    }
}
