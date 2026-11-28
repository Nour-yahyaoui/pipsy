//! Shared graph drawing helpers for the math pack.
//!
//! Conventions (MATH-PACK.md): axes are ink at 2.5 with rounded caps and
//! small open arrowheads; guides are dashed `6 7` in `--pipsy-secondary`.
//! Helpers return path data (`d` strings) or full elements; the artwork
//! supplies colors through its classes so dark mode and theming keep working.

/// Path data for a pair of x/y axes with open arrowheads at the right and top.
///
/// `(left, bottom)` is the origin corner, `(right, top)` the arrow tips.
/// Matches the reference item 08 axis markup byte for byte for its inputs.
///
/// ```
/// let d = pipsy::math::graph::axes(40.0, 260.0, 372.0, 32.0);
/// assert_eq!(d, "M40 260H372M364 254L372 260L364 266M40 260V32M34 40L40 32L46 40");
/// ```
pub fn axes(left: f32, bottom: f32, right: f32, top: f32) -> String {
    format!(
        "M{left} {bottom}H{right}M{r1} {a1}L{right} {bottom}L{r1} {a2}M{left} {bottom}V{top}M{b1} {t1}L{left} {top}L{b2} {t1}",
        left = num(left),
        bottom = num(bottom),
        right = num(right),
        top = num(top),
        r1 = num(right - 8.0),
        a1 = num(bottom - 6.0),
        a2 = num(bottom + 6.0),
        b1 = num(left - 6.0),
        b2 = num(left + 6.0),
        t1 = num(top + 8.0),
    )
}

/// Path data for a dashed guide/asymptote segment (the class supplies the
/// `6 7` dash pattern in `--pipsy-secondary`).
pub fn guide(x1: f32, y1: f32, x2: f32, y2: f32) -> String {
    format!(
        "M{a} {b}L{c} {d2}",
        a = num(x1),
        b = num(y1),
        c = num(x2),
        d2 = num(y2)
    )
}

/// Sample a function into a smooth polyline path (round caps make the joints
/// invisible). `samples` defaults to a step every ~4 user units.
pub fn curve(f: impl Fn(f32) -> f32, x0: f32, x1: f32, samples: usize) -> String {
    assert!(samples >= 2, "need at least two samples");
    let n = samples.max(2) as f32;
    let mut out = String::new();
    for i in 0..samples {
        let t = i as f32 / (n - 1.0);
        let x = x0 + (x1 - x0) * t;
        let command = if i == 0 { "M" } else { "L" };
        out.push_str(&format!("{command}{} {}", num(x), num(f(x))));
    }
    out
}

fn num(value: f32) -> String {
    let rounded = (value * 10.0).round() / 10.0;
    if (rounded - rounded.round()).abs() < 0.05 {
        format!("{}", rounded.round() as i64)
    } else {
        format!("{rounded}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn axes_match_the_reference_markup() {
        assert_eq!(
            axes(40.0, 260.0, 372.0, 32.0),
            "M40 260H372M364 254L372 260L364 266M40 260V32M34 40L40 32L46 40"
        );
    }

    #[test]
    fn guide_goes_corner_to_corner() {
        assert_eq!(guide(40.0, 100.0, 360.0, 100.0), "M40 100L360 100");
    }

    #[test]
    fn sine_reaches_one_at_half_pi() {
        // The canonical math check: sin(π/2) = 1 lands exactly on the top row.
        let mapping = |v: f32| 150.0 - 100.0 * v; // y = mid - amplitude * value
        let half_pi_x = 40.0 * core::f32::consts::FRAC_PI_2;
        let d = curve(|x| mapping(f32::sin(x / 40.0)), 0.0, half_pi_x, 33);
        assert!(d.ends_with("L62.8 50"), "last sample must be the peak: {d}");
    }
}
