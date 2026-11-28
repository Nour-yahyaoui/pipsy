//! Pipsy mascot parts as reusable SVG fragments.
//!
//! The math pack draws Pipsy in several poses; these helpers keep every pose
//! on the same geometry (derived from the canonical `pip` illustration) so the
//! mascot looks identical everywhere. Fragment colors use CSS variables with
//! pack fallbacks; geometry matches `pip.svg` at scale 1.
//!
//! The scripts that generate the math art (`scripts/math/compute.mjs`) mirror
//! these constants; the test below pins the two together.
//!
//! ```
//! let pip = pipsy::math::mascot::Mascot::new(256.0, 296.0, 1.0, 5.0);
//! assert!(pip.body().contains("cx=\"256\" cy=\"296\" rx=\"148\" ry=\"158\""));
//! ```

/// Body radii in the 512-unit reference geometry.
pub const BODY_RX: f32 = 148.0;
/// Body vertical radius (the head *is* the body — big heads, per STYLE.md).
pub const BODY_RY: f32 = 158.0;
/// Horizontal eye offset from the body center.
pub const EYE_DX: f32 = 34.0;
/// Vertical eye offset (eyes sit above the face center).
pub const EYE_DY: f32 = 28.0;
/// Pupil radius.
pub const EYE_R: f32 = 14.0;
/// Horizontal highlight offset relative to a pupil.
pub const HIGHLIGHT_DX: f32 = -5.0;
/// Vertical highlight offset relative to a pupil.
pub const HIGHLIGHT_DY: f32 = -6.0;
/// Highlight radius relative to a pupil.
pub const HIGHLIGHT_R: f32 = 4.5;
/// Horizontal blush offset.
pub const BLUSH_DX: f32 = 72.0;
/// Vertical blush offset.
pub const BLUSH_DY: f32 = 2.0;
/// Blush radius.
pub const BLUSH_R: f32 = 14.0;
/// Antenna line length above the body top.
pub const ANTENNA_LINE: f32 = 32.0;
/// Antenna ball radius.
pub const ANTENNA_BALL_R: f32 = 16.0;
/// Arm ellipse horizontal radius.
pub const ARM_RX: f32 = 30.0;
/// Arm ellipse vertical radius.
pub const ARM_RY: f32 = 50.0;
/// Foot ellipse horizontal offset.
pub const FOOT_DX: f32 = 46.0;
/// Foot ellipse vertical offset.
pub const FOOT_DY: f32 = 160.0;
/// Foot ellipse horizontal radius.
pub const FOOT_RX: f32 = 32.0;
/// Foot ellipse vertical radius.
pub const FOOT_RY: f32 = 17.0;

const PRIMARY: &str = "var(--pipsy-primary,#FF8A5B)";
const ACCENT: &str = "var(--pipsy-accent,#FFC857)";
const INK: &str = "var(--pipsy-ink,#3B2F4A)";
const WHITE: &str = "var(--pipsy-white,#FFFFFF)";

fn num(value: f32) -> String {
    let rounded = (value * 100.0).round() / 100.0;
    if (rounded - rounded.round()).abs() < 0.005 {
        format!("{}", rounded.round() as i64)
    } else {
        let text = format!("{rounded:.2}");
        text.trim_end_matches('0').trim_end_matches('.').to_string()
    }
}

/// Which side an arm is on (from the viewer's perspective, `left` is x-minor).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    /// Viewer-left arm (negative x offsets).
    Left,
    /// Viewer-right arm (positive x offsets).
    Right,
}

/// A Pipsy mascot generator anchored at a body center with a scale.
#[derive(Clone, Copy, Debug)]
pub struct Mascot {
    /// Body center x on the canvas.
    pub cx: f32,
    /// Body center y on the canvas.
    pub cy: f32,
    /// Scale relative to the 512-unit reference geometry.
    pub s: f32,
    /// Ink stroke width on canvas.
    pub stroke: f32,
}

impl Mascot {
    /// Create a mascot generator. `stroke` is the ink width on canvas.
    pub const fn new(cx: f32, cy: f32, s: f32, stroke: f32) -> Self {
        Self { cx, cy, s, stroke }
    }

    fn w(&self) -> String {
        num(self.stroke)
    }

    /// The coral body blob (also the head — big heads, per STYLE.md).
    pub fn body(&self) -> String {
        format!(
            "<ellipse cx=\"{}\" cy=\"{}\" rx=\"{}\" ry=\"{}\" fill=\"{PRIMARY}\" stroke=\"{INK}\" stroke-width=\"{}\"/>",
            num(self.cx),
            num(self.cy),
            num(BODY_RX * self.s),
            num(BODY_RY * self.s),
            self.w(),
        )
    }

    /// Antenna line plus accent ball on top of the body.
    pub fn antenna(&self) -> String {
        let top = self.cy - BODY_RY * self.s;
        format!(
            "<path d=\"M{cx} {top}L{cx} {tip}\" fill=\"none\" stroke=\"{INK}\" stroke-width=\"{w}\"/><circle cx=\"{cx}\" cy=\"{ball}\" r=\"{r}\" fill=\"{ACCENT}\" stroke=\"{INK}\" stroke-width=\"{w}\"/>",
            cx = num(self.cx),
            top = num(top),
            tip = num(top - ANTENNA_LINE * self.s),
            ball = num(top - ANTENNA_LINE * self.s - 2.0 * self.s - ANTENNA_BALL_R * self.s),
            r = num(ANTENNA_BALL_R * self.s),
            w = self.w(),
        )
    }

    /// Eyes with highlights; `(dx, dy)` shifts the pupils in scale units
    /// (for example up-and-right glances), plus a mood line for the mouth.
    pub fn eyes(&self, dx: f32, dy: f32) -> String {
        let mut out = String::new();
        for sign in [-1.0, 1.0] {
            let ex = self.cx + sign * EYE_DX * self.s + dx * self.s;
            let ey = self.cy - EYE_DY * self.s + dy * self.s;
            out.push_str(&format!(
                "<circle cx=\"{cx}\" cy=\"{cy}\" r=\"{r}\" fill=\"{INK}\" stroke=\"none\"/><circle cx=\"{hx}\" cy=\"{hy}\" r=\"{hr}\" fill=\"{WHITE}\" stroke=\"none\"/>",
                cx = num(ex),
                cy = num(ey),
                r = num(EYE_R * self.s),
                hx = num(ex + HIGHLIGHT_DX * self.s),
                hy = num(ey + HIGHLIGHT_DY * self.s),
                hr = num(HIGHLIGHT_R * self.s),
            ));
        }
        out
    }

    /// The standard happy smile.
    pub fn smile(&self) -> String {
        format!(
            "<path d=\"M{a} {b}Q{cx} {c}{d} {b}\" fill=\"none\" stroke=\"{INK}\" stroke-width=\"{w}\"/>",
            a = num(self.cx - 24.0 * self.s),
            b = num(self.cy + 10.0 * self.s),
            c = num(self.cy + 34.0 * self.s),
            d = num(self.cx + 24.0 * self.s),
            cx = num(self.cx),
            w = self.w(),
        )
    }

    /// A small round "surprised/unsure" mouth.
    pub fn mouth_o(&self) -> String {
        format!(
            "<ellipse cx=\"{cx}\" cy=\"{cy}\" rx=\"{rx}\" ry=\"{ry}\" fill=\"{INK}\" stroke=\"none\"/>",
            cx = num(self.cx),
            cy = num(self.cy + 22.0 * self.s),
            rx = num(10.0 * self.s),
            ry = num(12.0 * self.s),
        )
    }

    /// Blush dots in accent at 45% opacity.
    pub fn blush(&self) -> String {
        let mut out = String::new();
        for sign in [-1.0, 1.0] {
            out.push_str(&format!(
                "<circle cx=\"{cx}\" cy=\"{cy}\" r=\"{r}\" fill=\"{ACCENT}\" opacity=\"0.45\" stroke=\"none\"/>",
                cx = num(self.cx + sign * BLUSH_DX * self.s),
                cy = num(self.cy + BLUSH_DY * self.s),
                r = num(BLUSH_R * self.s),
            ));
        }
        out
    }

    /// Both feet under the body.
    pub fn feet(&self) -> String {
        let mut out = String::new();
        for sign in [-1.0, 1.0] {
            out.push_str(&format!(
                "<ellipse cx=\"{cx}\" cy=\"{cy}\" rx=\"{rx}\" ry=\"{ry}\" fill=\"{PRIMARY}\" stroke=\"{INK}\" stroke-width=\"{w}\"/>",
                cx = num(self.cx + sign * FOOT_DX * self.s),
                cy = num(self.cy + FOOT_DY * self.s),
                rx = num(FOOT_RX * self.s),
                ry = num(FOOT_RY * self.s),
                w = self.w(),
            ));
        }
        out
    }

    /// One arm: an ellipse offset from the body center (in scale units) and
    /// rotated by `degrees` around its own center.
    pub fn arm(&self, side: Side, dx: f32, dy: f32, degrees: f32) -> String {
        let sign = match side {
            Side::Left => -1.0,
            Side::Right => 1.0,
        };
        let cx = self.cx + sign * dx * self.s;
        let cy = self.cy + dy * self.s;
        let rotation = sign * degrees;
        format!(
            "<ellipse cx=\"{cx}\" cy=\"{cy}\" rx=\"{rx}\" ry=\"{ry}\" fill=\"{PRIMARY}\" stroke=\"{INK}\" stroke-width=\"{w}\" transform=\"rotate({rot} {cx} {cy})\"/>",
            cx = num(cx),
            cy = num(cy),
            rx = num(ARM_RX * self.s),
            ry = num(ARM_RY * self.s),
            w = self.w(),
            rot = num(rotation),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::get;

    #[test]
    fn body_matches_the_canonical_pip_geometry() {
        let pip = Mascot::new(256.0, 296.0, 1.0, 5.0);
        let canonical = get("pip").expect("pip is registered");
        assert!(canonical
            .svg()
            .contains("<ellipse cx=\"256\" cy=\"296\" rx=\"148\" ry=\"158\""));
        assert!(pip
            .body()
            .contains("cx=\"256\" cy=\"296\" rx=\"148\" ry=\"158\""));
        assert!(pip.body().contains("stroke-width=\"5\""));
    }

    #[test]
    fn antenna_sits_above_the_body() {
        let pip = Mascot::new(256.0, 296.0, 1.0, 5.0);
        // Canonical ball center: (256, 88) = 296 - 158 - 32 - 2 - 16.
        assert!(pip
            .antenna()
            .contains("<circle cx=\"256\" cy=\"88\" r=\"16\""));
    }

    #[test]
    fn eyes_offset_with_the_gaze() {
        let pip = Mascot::new(256.0, 296.0, 1.0, 5.0);
        assert!(pip
            .eyes(0.0, 0.0)
            .contains("<circle cx=\"222\" cy=\"268\" r=\"14\""));
        assert!(pip
            .eyes(8.0, -8.0)
            .contains("<circle cx=\"230\" cy=\"260\" r=\"14\""));
    }

    #[test]
    fn arms_rotate_on_their_own_center() {
        let pip = Mascot::new(256.0, 296.0, 1.0, 5.0);
        let left = pip.arm(Side::Left, 159.0, 22.0, 33.0);
        assert!(left.contains("rotate(-33 97 318)"), "got {left}");
    }
}
