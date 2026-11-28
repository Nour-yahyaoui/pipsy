"""Validator unit tests for scripts/generate.py (STYLE.md section 8)."""

import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("pipsy_generate", ROOT / "scripts" / "generate.py")
generate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generate)

VALID = """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <g stroke="#2F2E41" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="256" cy="256" r="120" fill="#FF8A5B"/>
    <circle cx="220" cy="230" r="18" fill="#2F2E41" stroke="none"/>
    <path d="M220 320 Q 256 350 292 320" fill="none"/>
  </g>
</svg>
"""


class NamingTests(unittest.TestCase):
    def test_rust_names(self):
        self.assertEqual(generate.rust_name("rocket"), "rocket")
        self.assertEqual(generate.rust_name("sun-rays"), "sun_rays")
        self.assertEqual(generate.rust_name("box"), "box_art")
        self.assertEqual(generate.rust_name("type"), "type_art")

    def test_python_names(self):
        self.assertEqual(generate.python_name("rocket"), "rocket")
        self.assertEqual(generate.python_name("empty-inbox"), "empty_inbox")
        self.assertEqual(generate.python_name("class"), "class_art")
        self.assertEqual(generate.python_name("from"), "from_art")
        self.assertEqual(generate.python_name("match"), "match_art")
        self.assertEqual(generate.python_name("type"), "type_art")

    def test_empty_python_modules_compile(self):
        gen_src = generate.python_generated_module([], [], "0.1.0")
        art_src = generate.python_art_module([], [])
        compile(gen_src, "<_generated.py>", "exec")
        compile(art_src, "<art.py>", "exec")

    def test_kebab_pattern(self):
        for good in ("rocket", "empty-inbox", "sunrise-cat", "a1-b2"):
            self.assertIsNotNone(generate.NAME.match(good))
        for bad in ("Rocket", "rocket-", "-rocket", "rocket--cat", "", "rockét", "rocket.svg"):
            self.assertIsNone(generate.NAME.match(bad))


class SvgValidationTests(unittest.TestCase):
    def validate(self, svg):
        generate.validate_svg("probe", svg)

    def test_valid_minimal_illustration_passes(self):
        self.validate(VALID)

    def test_canvas_is_immutable(self):
        for change in ('width="256"', 'height="256"', 'viewBox="0 0 256 256"'):
            self.assertRaises(ValueError, self.validate, VALID.replace('width="512" height="512" viewBox="0 0 512 512"', change))

    def test_foreign_hex_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("#FF8A5B", "#FF0000"))

    def test_lowercase_hex_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("#FF8A5B", "#ff8a5b"))

    def test_thin_stroke_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace('stroke-width="5"', 'stroke-width="2"'))

    def test_miter_join_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace('stroke-linejoin="round"', 'stroke-linejoin="miter"'))

    def test_non_ink_stroke_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace('stroke="#2F2E41"', 'stroke="#FF8A5B"'))

    def test_gradient_rejected(self):
        svg = VALID.replace(
            "</svg>",
            "<defs><linearGradient id=\"g\"><stop offset=\"0\"/></linearGradient></defs></svg>",
        )
        self.assertRaises(ValueError, self.validate, svg)

    def test_text_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("</svg>", "<text>hi</text></svg>"))

    def test_class_attribute_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("<g ", '<g class="x" '))

    def test_external_url_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("</svg>", '<g id="x" clip-path="url(#y)"/></svg>'))

    def test_var_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("#FF8A5B", "var(--pipsy-primary, #FF8A5B)"))

    def test_missing_fill_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace(' fill="#FF8A5B"', ""))

    def test_dangling_use_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("</svg>", '<use href="#nope"/></svg>'))

    def test_bad_path_command_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("M220 320", "X220 320"))

    def test_duplicate_id_rejected(self):
        svg = VALID.replace(
            "</svg>",
            '<defs><clipPath id="a"><rect width="10" height="10"/></clipPath>'
            '<clipPath id="a"><rect width="10" height="10"/></clipPath></defs></svg>',
        )
        self.assertRaises(ValueError, self.validate, svg)

    def test_clip_path_must_reference_clippath(self):
        svg = VALID.replace(
            "</svg>",
            '<defs><g id="a"/></defs><g clip-path="url(#a)"><circle r="10" fill="#FF8A5B"/></g></svg>',
        )
        self.assertRaises(ValueError, self.validate, svg)

    def test_invisible_shape_rejected(self):
        self.assertRaises(ValueError, self.validate, VALID.replace(' fill="none"', ' fill="none" stroke="none"'))

    def test_no_newlines_or_tabs(self):
        self.assertRaises(ValueError, self.validate, VALID.replace("\n", "\r\n"))
        self.assertRaises(ValueError, self.validate, VALID.replace("<g ", "<g\t"))


class CollectionRuleTests(unittest.TestCase):
    def test_palette_table_is_the_source_of_truth(self):
        self.assertEqual(
            {css: hex for hex, (css, _) in generate.PALETTE.items()},
            generate.load_collection()[0]["palette"],
        )


class RustModuleTreeTests(unittest.TestCase):
    """items.rs is a file module: every `pub mod` must pin its real file."""

    def test_item_modules_resolve_to_existing_files(self):
        import re

        text = (generate.ROOT / "crates/pipsy/src/math/items.rs").read_text("utf-8")
        lines = text.splitlines()
        declared = []
        bare = []
        for index, line in enumerate(lines):
            match = re.fullmatch(r"pub mod ([a-z0-9_]+);", line.strip())
            if not match:
                continue
            previous = lines[index - 1].strip() if index else ""
            pinned = re.fullmatch(r'#\[path = "([^"]+)"\]', previous)
            if pinned:
                declared.append((pinned.group(1), match.group(1)))
            else:
                bare.append(match.group(1))
        self.assertEqual(bare, [], "every declaration needs an explicit #[path]")
        math_dir = generate.ROOT / "crates/pipsy/src/math"
        for file_name, module in declared:
            self.assertEqual(file_name, f"{module}.rs", "path pin must match the module name")
            self.assertTrue((math_dir / file_name).is_file(), f"missing {file_name}")
        collection, _, _, _ = generate.load_collection()
        expected = {generate.math_module(i["name"]) for i in collection["illustrations"] if "source" in i}
        self.assertEqual({module for _, module in declared}, expected)
        # generated.rs references `crate::math::<module>::SVG`; mod.rs re-exports.
        generated = (generate.ROOT / "crates/pipsy/src/generated.rs").read_text("utf-8")
        for module in {module for _, module in declared}:
            self.assertIn(f"crate::math::{module}::SVG", generated)
        mod_rs = (generate.ROOT / "crates/pipsy/src/math/mod.rs").read_text("utf-8")
        self.assertIn("pub use items::*;", mod_rs)


if __name__ == "__main__":
    unittest.main()
