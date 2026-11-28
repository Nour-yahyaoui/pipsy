//! Big, friendly SVG illustrations for web apps, embedded at compile time.
//!
//! Pipsy is the "big scenes and characters" sibling of `actix-icons`: instead
//! of 24 × 24 interface glyphs it ships large, cute, colorful illustrations
//! with soft flat colors and rounded ink strokes (see STYLE.md in the
//! repository). No network, filesystem, allocation, unsafe code, or
//! dependencies. Works in `no_std`.
//!
//! ```
//! // The registry is compiled in; lookups take an exact kebab-case name.
//! assert_eq!(pipsy::get(""), None);
//! assert_eq!(pipsy::ALL.len(), pipsy::NAMES.len());
//! ```
//!
//! Names use kebab-case for [`get`], and snake_case for the [`art`] accessors.
//! Rust keywords get an `_art` suffix (e.g. [`art::box_art`]).
//! Returned SVGs are decorative markup by default: add `aria-hidden="true"`
//! to your wrapper, or supply an accessible label in the consuming application.
//!
//! The Math Pack (module [`math`], see MATH-PACK.md) needs string building for
//! its glyph API, so the crate is `no_std` only when the `math` feature is
//! disabled; `full` (the default) includes it.
#![cfg_attr(not(feature = "math"), no_std)]
#![forbid(unsafe_code)]
#![warn(missing_docs)]

use core::fmt;

#[rustfmt::skip]
mod generated;
pub use generated::{art, ALL, NAMES};

/// The math pack: lesson illustrations plus glyph and graph helpers.
#[cfg(feature = "math")]
pub mod math;

/// Pipsy mascot parts as reusable SVG fragments (used by the math pack).
#[cfg(feature = "math")]
pub mod mascot;

/// An immutable illustration backed entirely by compile-time static data.
///
/// Cheap to copy; use [`Illustration::svg`] for a borrowed SVG or
/// [`fmt::Display`] when writing to an output. The SVG uses the default Pipsy
/// palette and a 512 × 512 viewBox.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Illustration {
    name: &'static str,
    title: &'static str,
    svg: &'static str,
    categories: &'static [&'static str],
}

impl Illustration {
    /// The canonical kebab-case name. Aliases resolve to this name.
    pub const fn name(self) -> &'static str {
        self.name
    }

    /// A short human-readable title from the collection metadata.
    pub const fn title(self) -> &'static str {
        self.title
    }

    /// The embedded SVG markup, with no allocation or copying.
    pub const fn svg(self) -> &'static str {
        self.svg
    }

    /// Category slugs from the shared collection metadata; the first one is
    /// the primary category, which also drives the crate feature gate.
    pub const fn categories(self) -> &'static [&'static str] {
        self.categories
    }
}

impl fmt::Display for Illustration {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.svg)
    }
}

impl AsRef<str> for Illustration {
    fn as_ref(&self) -> &str {
        self.svg
    }
}

/// Look up an illustration by its exact, case-sensitive kebab-case name.
///
/// Uses a sorted static registry: O(log n), no hashing or allocation. Aliases
/// resolve to their canonical name. Unknown names return `None`.
///
/// ```
/// assert!(pipsy::get("").is_none());
/// assert!(pipsy::get("Settings").is_none());
/// ```
pub fn get(name: &str) -> Option<Illustration> {
    let canonical = generated::resolve_alias(name);
    NAMES.binary_search(&canonical).ok().map(|index| ALL[index])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lookup_rejects_empty_and_unknown_names() {
        assert!(get("").is_none());
        assert!(get("Settings").is_none());
        assert!(get("not-an-illustration").is_none());
    }

    #[test]
    fn registry_is_sorted_and_aligned() {
        assert_eq!(ALL.len(), NAMES.len());
        for index in 0..NAMES.len() {
            assert_eq!(NAMES[index], ALL[index].name());
            if index > 0 {
                assert!(NAMES[index - 1] < NAMES[index], "NAMES must be sorted");
            }
        }
    }

    #[test]
    fn every_svg_declares_the_canvas() {
        for illustration in ALL {
            assert!(
                illustration.svg().contains("viewBox=\"0 0 512 512\""),
                "missing canvas on {}",
                illustration.name(),
            );
        }
    }
}
