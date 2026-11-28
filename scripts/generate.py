#!/usr/bin/env python3
"""Validate Pipsy illustrations and deterministically generate every distribution.

Single source of truth: crates/pipsy/illustrations/*.svg plus
metadata/collection.json (both hand-maintained, one commit per illustration).
Everything else in packages/pipsy, packages/pipsy-py (generated modules,
static assets, README, licenses) and crates/pipsy/src/generated.rs is
generated here — no manual copies, no timestamps, no network, no third-party
Python modules.

With --check, every managed output is compared instead of written; the command
exits non-zero and lists drift when a generated file is missing, stale or
orphaned.

Validation enforces STYLE.md section 8: canvas, palette, ink strokes,
element/attribute allowlists, path grammar and internal reference integrity.
"""

import argparse
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NAME = re.compile(r"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$")
TAG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SEMVER = re.compile(r"^\d+\.\d+\.\d+$")
NUMBER = r"[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?"
FLOAT = re.compile(NUMBER + r"\Z")

CANVAS = "512"
VIEWBOX = "0 0 512 512"
XMLNS = "http://www.w3.org/2000/svg"
INK = "#2F2E41"
STROKE_MIN = 4.0
STROKE_MAX = 6.0

# Palette hex -> (CSS custom property, friendly name). Order defines pipsy.css.
PALETTE = {
    "#FF8A5B": ("--pipsy-primary", "coral"),
    "#FFC857": ("--pipsy-accent", "sunny yellow"),
    "#6C8CFF": ("--pipsy-secondary", "periwinkle"),
    "#7DD8B0": ("--pipsy-mint", "mint"),
    "#2F2E41": ("--pipsy-ink", "dark ink"),
    "#FFF6E9": ("--pipsy-cream", "cream"),
    "#FFFFFF": ("--pipsy-white", "white"),
}

# Rust keywords (plus reserved identifiers) that get an `_art` suffix.
KEYWORDS = set(
    "as async await break const continue crate dyn else enum extern false fn for "
    "if impl in let loop match mod move mut pub ref return self Self static struct "
    "super trait true type unsafe use where while abstract become box do final "
    "macro override priv typeof unsized virtual yield try gen".split()
)

# Python hard + soft keywords that get an `_art` suffix in `pipsy.art`.
PYTHON_KEYWORDS = set(
    "False None True and as assert async await break case class continue def del "
    "elif else except finally for from global if import in is lambda match "
    "nonlocal not or pass raise return try type while with yield _".split()
)

# ------------------------------------------------------------------ math pack
# Extra palette members from MATH-PACK.md: internal-variable fallbacks, plus
# five skin tones for people illustrations. `#3B2F4A` is the pack's standalone
# ink fallback inside `var(--pipsy-ink, #3B2F4A)` when pipsy.css is not loaded.
MATH_INK_FALLBACK = "#3B2F4A"
MATH_FALLBACKS = {
    "--pipsy-soft": "#FFF4E6",
    "--pipsy-ink-dark": "#F3E9FF",
    "--pipsy-soft-dark": "#2A2238",
}
SKINS = [
    ("--pipsy-skin-1", "#F7D1B4"),
    ("--pipsy-skin-2", "#E8B48C"),
    ("--pipsy-skin-3", "#C98E68"),
    ("--pipsy-skin-4", "#9C6748"),
    ("--pipsy-skin-5", "#6E4630"),
]
MATH_PALETTE = frozenset(PALETTE) | set(MATH_FALLBACKS.values()) | {MATH_INK_FALLBACK} | {hex for _, hex in SKINS}
MATH_VARS = frozenset(css for _, (css, _) in PALETTE.items()) | set(MATH_FALLBACKS) | {name for name, _ in SKINS}
MATH_CANVASES = ("0 0 400 300", "0 0 200 200")
KEYFRAME_PROPS = frozenset({"transform", "opacity", "stroke-dashoffset"})
STATIC_BUDGET = 8192
ANIMATED_BUDGET = 12288
MATH_ROOT_ATTRS = frozenset({"viewBox", "class", "role", "aria-labelledby", "id", "data-pipsy-static"})
MATH_PAINT_ATTRS = frozenset(
    {"fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-linecap",
     "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "opacity", "transform",
     "id", "class", "clip-path", "clip-rule", "data-pipsy-static"}
)
MATH_ELEMENTS = frozenset(
    {"svg", "title", "style", "g", "defs", "clipPath", "use", "path", "circle",
     "ellipse", "rect", "line", "polyline", "polygon"}
)

ROOT_ATTRS = {"xmlns": XMLNS, "width": CANVAS, "height": CANVAS, "viewBox": VIEWBOX}
# Optional inherited defaults on the root element; when present they must be
# "round", so every stroked shape in the file gets rounded caps and joins.
ROOT_INHERITED = {"stroke-linecap", "stroke-linejoin"}
STROKE_ATTRS = ("stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray")
PAINT_ATTRS = {
    "fill",
    "fill-rule",
    "fill-opacity",
    "stroke-opacity",
    "opacity",
    "clip-path",
    "clip-rule",
    "transform",
    "id",
}
SHAPE_ATTRS = {
    "path": {"d"},
    "circle": {"cx", "cy", "r"},
    "ellipse": {"cx", "cy", "rx", "ry"},
    "rect": {"x", "y", "width", "height", "rx", "ry"},
    "line": {"x1", "y1", "x2", "y2"},
    "polyline": {"points"},
    "polygon": {"points"},
}
SHAPE_ELEMENTS = frozenset(SHAPE_ATTRS)
ALLOWED_ELEMENTS = SHAPE_ELEMENTS | {"svg", "g", "defs", "clipPath", "use"}
NUMBER_ATTRS = {"cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "x1", "x2", "y1", "y2"}
TRANSFORM_CMD = re.compile(r"(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^()]*)\)")

MANAGED_TREES = (
    "packages/pipsy/illustrations",
    "packages/pipsy/dist/illustrations",
    "packages/pipsy-py/src/pipsy/django/static/pipsy/illustrations",
)


class ValidationError(ValueError):
    """Raised when artwork or metadata breaks a STYLE.md rule."""


def require(condition, message):
    if not condition:
        raise ValidationError(message)


def rust_name(name):
    """Kebab-case to snake_case; Rust keywords get an `_art` suffix."""
    value = name.replace("-", "_")
    return value + "_art" if value in KEYWORDS else value


def python_name(name):
    """Kebab-case to snake_case; Python keywords get an `_art` suffix."""
    value = name.replace("-", "_")
    return value + "_art" if value in PYTHON_KEYWORDS else value


def js(value):
    """Deterministic JavaScript string/JSON literal."""
    return json.dumps(value, separators=(",", ":"))


def math_module(name):
    """Registry name -> Rust module name under src/math (no `math_` prefix)."""
    snake = rust_name(name)
    return snake[len("math_"):] if snake.startswith("math_") else snake


def camel_case(name):
    """`math-limit-approach` -> `mathLimitApproach` (npm named exports)."""
    parts = name.split("-")
    return parts[0] + "".join(part[:1].upper() + part[1:] for part in parts[1:])


# ---------------------------------------------------------------- path grammar


def validate_path(data):
    """Walk path command grammar; arc flags and finiteness (as actix-icons does)."""
    data = data.strip()
    require(data, "empty path data")
    require(data[0] in ("M", "m"), "path must start with moveto")
    arities = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4, "T": 2, "A": 7, "Z": 0}
    i = 0

    def skip(index):
        while index < len(data) and data[index] in " ,\t\r\n":
            index += 1
        return index

    while i < len(data):
        command = data[i].upper()
        require(command in arities, f"unknown path command {data[i]!r}")
        i = skip(i + 1)
        arity = arities[command]
        if arity == 0:
            require(i == len(data) or data[i].isalpha(), "numbers after closepath")
            continue
        groups = 0
        while i < len(data) and not data[i].isalpha():
            for argument in range(arity):
                i = skip(i)
                if command == "A" and argument in (3, 4):
                    require(i < len(data) and data[i] in "01", "invalid arc flag")
                    i += 1
                else:
                    number = re.match(NUMBER, data[i:])
                    require(number is not None, f"wrong number of {command} arguments")
                    value = number[0]
                    i += len(value)
                require(math.isfinite(float(value)), "non-finite path number")
                if command == "A" and argument in (0, 1):
                    require(float(value) >= 0, "negative arc radii")
            groups += 1
            i = skip(i)
        require(groups > 0, f"missing {command} arguments")


def validate_number(value, label, minimum=None, maximum=None):
    require(FLOAT.match(value) is not None, f"{label} must be a number, got {value!r}")
    number = float(value)
    require(math.isfinite(number), f"{label} must be finite")
    if minimum is not None:
        require(number >= minimum, f"{label} must be >= {minimum}")
    if maximum is not None:
        require(number <= maximum, f"{label} must be <= {maximum}")


def validate_transform(value, label):
    body = value.strip()
    require(body != "", f"{label} must not be empty")
    consumed = 0
    for match in TRANSFORM_CMD.finditer(body):
        consumed += 1
        for argument in re.split(r"[\s,]+", match.group(2).strip()):
            if argument:
                validate_number(argument, f"{label} argument")
    require(consumed > 0, f"{label} has no valid transform command")
    rebuilt = "".join(match.group(0) for match in TRANSFORM_CMD.finditer(body)).replace(" ", "")
    require(rebuilt == body.replace(" ", ""), f"{label} contains unsupported syntax")


# ------------------------------------------------------------- SVG validation


def local_name(tag):
    return tag.rsplit("}", 1)[-1]


class Stroke:
    """Inherited stroke state: (stroke, width, cap, join)."""

    __slots__ = ("stroke", "width", "cap", "join")

    def __init__(self, stroke, width, cap, join):
        self.stroke = stroke
        self.width = width
        self.cap = cap
        self.join = join


def inherit_stroke(state, attrs):
    """Apply local stroke attributes on top of an inherited (possibly None) state."""
    return Stroke(
        attrs.get("stroke", state.stroke if state else None),
        attrs.get("stroke-width", state.width if state else None),
        attrs.get("stroke-linecap", state.cap if state else None),
        attrs.get("stroke-linejoin", state.join if state else None),
    )


def validate_svg(name, text):
    """Validate one illustration against STYLE.md section 8. Raises ValueError."""
    require(NAME.match(name) is not None, f"name {name!r} is not kebab-case")
    require(text.startswith("<svg"), "file must start with the root <svg element")
    require("\t" not in text and "\r" not in text, "no tabs or carriage returns allowed")
    require(text.endswith("\n") and not text.endswith("\n\n"), "exactly one trailing newline required")
    require("var(" not in text, "CSS var() is not allowed")
    require("<script" not in text and "<style" not in text, "script/style elements are not allowed")
    require("<text" not in text and "<image" not in text, "text/image elements are not allowed")
    require("data:" not in text, "data URIs are not allowed")
    require(
        text.count("http://") == 1 and XMLNS in text,
        "external URLs are not allowed (the xmlns declaration is the only URL)",
    )

    root = ET.fromstring(text)
    require(local_name(root.tag) == "svg", "root element must be svg")
    root_attrs = dict(root.attrib)
    # ElementTree consumes the xmlns declaration; the raw-text check below
    # guarantees it exists exactly once, so only paintable attrs live in attrib.
    require(
        set(root_attrs) <= (set(ROOT_ATTRS) - {"xmlns"}) | ROOT_INHERITED,
        f"root attributes must be {sorted(ROOT_ATTRS)} plus optional {sorted(ROOT_INHERITED)}",
    )
    for key in ROOT_INHERITED & set(root_attrs):
        require(root_attrs[key] == "round", f"root {key} must be round")
    for key, expected in ROOT_ATTRS.items():
        if key == "xmlns":
            continue
        require(root_attrs.get(key) == expected, f"root {key} must be {expected!r}")

    ids = {}
    refs = []
    drawing_shapes = 0

    def walk(element, stroke, fill, renderable):
        nonlocal drawing_shapes
        tag = local_name(element.tag)
        require(tag in ALLOWED_ELEMENTS, f"element <{tag}> is not allowed")
        attrs = dict(element.attrib)
        label = f"<{tag}>"

        if tag == "svg":
            allowed = (set(ROOT_ATTRS) - {"xmlns"}) | ROOT_INHERITED
        elif tag == "g":
            allowed = PAINT_ATTRS | set(STROKE_ATTRS)
        elif tag == "defs":
            allowed = {"id"}
        elif tag == "clipPath":
            allowed = {"id"}
        elif tag == "use":
            allowed = {"href", "x", "y", "id"}
        else:
            allowed = SHAPE_ATTRS[tag] | PAINT_ATTRS | set(STROKE_ATTRS)
        unexpected = set(attrs) - allowed
        require(not unexpected, f"{label} has unsupported attributes: {sorted(unexpected)}")

        if "id" in attrs:
            require(attrs["id"] not in ids, f"duplicate id {attrs['id']!r}")
            ids[attrs["id"]] = tag

        if "transform" in attrs:
            validate_transform(attrs["transform"], f"{label} transform")
        for key in ("opacity", "fill-opacity", "stroke-opacity"):
            if key in attrs:
                validate_number(attrs[key], f"{label} {key}", minimum=0.0, maximum=1.0)
        for key in NUMBER_ATTRS & set(attrs):
            validate_number(attrs[key], f"{label} {key}")

        if tag == "use":
            href = attrs.get("href", "")
            require(href.startswith("#") and len(href) > 1, "use href must be a local #id")
            refs.append((href[1:], "use"))
            for key in ("x", "y"):
                if key in attrs:
                    validate_number(attrs[key], f"use {key}")
        if "clip-path" in attrs:
            target = attrs["clip-path"]
            require(target.startswith("url(#") and target.endswith(")"), "clip-path must be url(#id)")
            refs.append((target[5:-1], "clip-path"))

        child_stroke = inherit_stroke(stroke, attrs) if renderable else stroke
        if tag in ("defs", "clipPath"):
            child_renderable = False
            child_fill = fill
        elif tag in SHAPE_ELEMENTS:
            child_renderable = renderable
            child_fill = fill
        else:
            child_renderable = renderable
            child_fill = attrs.get("fill", fill)

        if tag in SHAPE_ELEMENTS:
            if "d" in attrs:
                validate_path(attrs["d"])
            if "points" in attrs:
                numbers = re.findall(NUMBER, attrs["points"])
                require(
                    numbers and len(numbers) % 2 == 0 and re.sub(rf"[\s,]|{NUMBER}", "", attrs["points"]) == "",
                    "points must be numeric coordinate pairs",
                )
            if renderable:
                drawing_shapes += 1
                fill_value = attrs.get("fill", fill)
                require(fill_value is not None, f"{label} needs a fill (directly or inherited)")
                if fill_value != "none":
                    require(
                        fill_value in PALETTE,
                        f"{label} fill {fill_value!r} is not in the palette",
                    )
                effective = child_stroke
                if effective is not None and effective.stroke not in (None, "none"):
                    require(effective.stroke == INK, f"{label} stroke must be ink {INK}")
                    require(
                        effective.width is not None
                        and STROKE_MIN <= float(effective.width) <= STROKE_MAX,
                        f"{label} stroke-width must be {STROKE_MIN:g}–{STROKE_MAX:g}",
                    )
                    require(effective.cap == "round", f"{label} stroke-linecap must be round")
                    require(effective.join == "round", f"{label} stroke-linejoin must be round")
                    if "stroke-dasharray" in attrs:
                        dashes = attrs["stroke-dasharray"]
                        if dashes != "none":
                            require(
                                all(FLOAT.match(part) for part in re.split(r"[\s,]+", dashes) if part),
                                "stroke-dasharray must be numeric",
                            )
                if fill_value == "none":
                    require(
                        effective is not None
                        and effective.stroke not in (None, "none"),
                        f"{label} with fill=none must carry a visible ink stroke",
                    )

        for child in element:
            walk(child, child_stroke, child_fill, child_renderable)

    walk(root, inherit_stroke(None, root_attrs), None, True)
    require(drawing_shapes > 0, "illustration must contain at least one drawn shape")

    for target, kind in refs:
        require(target in ids, f"{kind} references undefined id #{target}")
        if kind == "clip-path":
            require(ids[target] == "clipPath", f"clip-path must reference a clipPath, not #{target}")


# ------------------------------------------------------------- math validation


def load_math_source(item):
    """Extract the single SVG const from a math pack Rust module."""
    name = item["name"]
    path = ROOT / "crates/pipsy" / item["source"]
    require(path.exists(), f"{name}: missing Rust source {item['source']}")
    text = path.read_text(encoding="utf-8")
    matches = [m for m in re.findall(r'r#"(.*?)"#;', text, re.DOTALL) if "<svg" in m]
    require(len(matches) == 1, f"{name} must declare exactly one SVG raw-string const")
    svg = matches[0]
    require(svg.startswith("<svg"), f"{name} const must start with <svg")
    require(svg.endswith("</svg>"), f"{name} const must end with </svg>")
    require(re.search(r"\bmod tests\b", text) is not None, f"{name} must carry unit tests")
    return svg + "\n"


def without_media(css):
    """Strip every @media block (their declarations are checked separately)."""
    while True:
        match = re.search(r"@media[^{]*", css)
        if match is None:
            return css
        start = css.index("{", match.end())
        depth = 0
        for index in range(start, len(css)):
            if css[index] == "{":
                depth += 1
            elif css[index] == "}":
                depth -= 1
                if depth == 0:
                    css = css[:match.start()] + css[index + 1:]
                    break
        else:
            return css


def keyframe_blocks(css):
    for match in re.finditer(r"@keyframes\s+([a-zA-Z][a-zA-Z0-9_-]*)\s*\{", css):
        start = match.end() - 1
        depth = 0
        for index in range(start, len(css)):
            if css[index] == "{":
                depth += 1
            elif css[index] == "}":
                depth -= 1
                if depth == 0:
                    yield match.group(1), css[start + 1:index]
                    break


def block(css, header):
    """Extract the body of a `@media ... header { ... }` block."""
    match = re.search(re.escape(header), css)
    if match is None:
        return None
    start = css.index("{", match.end())
    depth = 0
    for index in range(start, len(css)):
        if css[index] == "{":
            depth += 1
        elif css[index] == "}":
            depth -= 1
            if depth == 0:
                return css[start + 1:index]
    return None


def validate_math_svg(item, text):
    """Validate one math-pack illustration against MATH-PACK.md rules."""
    name = item["name"]
    animated = item["animated"]
    width, height = (float(v) for v in item["viewbox"].split()[2:])
    budget = ANIMATED_BUDGET if animated else STATIC_BUDGET
    require(len(text.encode("utf-8")) <= budget, f"{name} exceeds the {budget}-byte budget")
    require("\t" not in text and "\r" not in text, f"{name}: no tabs or carriage returns")
    require(text.endswith("\n") and not text.endswith("\n\n"), f"{name}: exactly one trailing newline")
    for forbidden in ("<text", "<script", "<image", "<foreignObject", "data:", "javascript:", "@import", "font-family", "@font-face"):
        require(forbidden not in text, f"{name}: {forbidden!r} is not allowed")
    require(text.count("http://") == 1 and XMLNS in text, f"{name}: external URLs are not allowed")

    for hex_value in re.findall(r"#[0-9A-Fa-f]{3,8}", text):
        require(hex_value in MATH_PALETTE, f"{name}: color {hex_value} is not in the math palette")
    for var_name in re.findall(r"--pipsy-[a-z0-9-]+", text):
        require(var_name in MATH_VARS, f"{name}: unknown CSS variable {var_name}")

    root = ET.fromstring(text)
    require(local_name(root.tag) == "svg", f"{name}: root must be svg")
    unexpected = set(root.attrib) - MATH_ROOT_ATTRS
    require(not unexpected, f"{name}: root attributes not allowed: {sorted(unexpected)}")
    require(root.get("viewBox") == item["viewbox"], f"{name}: viewBox must be {item['viewbox']}")
    require(name in (root.get("class") or "").split(), f"{name}: root class must include the registry name")
    require(root.get("role") == "img", f"{name}: role=img required")
    title_id = f"{name}__t"
    require(root.get("aria-labelledby") == title_id, f"{name}: aria-labelledby must reference the title")

    ids = {}
    refs = []
    style_content = None
    for element in root.iter():
        tag = local_name(element.tag)
        require(tag in MATH_ELEMENTS, f"{name}: element <{tag}> is not allowed")
        attrs = dict(element.attrib)
        if tag == "title":
            require(set(attrs) <= {"id"}, f"{name}: <title> attributes")
            require(element.text and element.text.strip(), f"{name}: <title> must have content")
        elif tag == "style":
            require(not attrs, f"{name}: <style> must be attribute-free")
            require(style_content is None, f"{name}: only one <style> element")
            style_content = (element.text or "")
        elif tag == "svg":
            pass
        elif tag == "g":
            require(set(attrs) <= MATH_PAINT_ATTRS, f"{name}: <g> attributes {sorted(set(attrs) - MATH_PAINT_ATTRS)}")
        elif tag == "use":
            require(set(attrs) <= {"href", "x", "y", "id", "class"}, f"{name}: <use> attributes")
        elif tag in SHAPE_ELEMENTS:
            require(
                set(attrs) <= SHAPE_ATTRS[tag] | MATH_PAINT_ATTRS,
                f"{name}: <{tag}> attributes {sorted(set(attrs) - SHAPE_ATTRS[tag] - MATH_PAINT_ATTRS)}",
            )
        elif tag in ("defs", "clipPath"):
            require(set(attrs) <= {"id", "class"}, f"{name}: <{tag}> attributes")
        if "id" in attrs:
            value = attrs["id"]
            require(value == name or value.startswith(f"{name}__"), f"{name}: unprefixed id {value!r}")
            require(value not in ids, f"{name}: duplicate id {value!r}")
            ids[value] = tag
        for token in (attrs.get("class") or "").split():
            require(token == name or token.startswith(f"{name}__"), f"{name}: unprefixed class {token!r}")
        if tag == "use":
            href = attrs.get("href", "")
            require(href.startswith("#") and len(href) > 1, f"{name}: use href must be a local #id")
            refs.append((href[1:], "use"))
        if "clip-path" in attrs:
            target = attrs["clip-path"]
            require(target.startswith("url(#") and target.endswith(")"), f"{name}: clip-path must be url(#id)")
            refs.append((target[5:-1], "clip-path"))
        if tag in SHAPE_ELEMENTS:
            if "d" in attrs:
                validate_path(attrs["d"])
            for key in NUMBER_ATTRS & set(attrs):
                validate_number(attrs[key], f"{name} {key}", minimum=-40.0, maximum=max(width, height) + 40.0)
            if "stroke-width" in attrs:
                validate_number(attrs["stroke-width"], f"{name} stroke-width", minimum=2.0, maximum=6.0)
            if "transform" in attrs:
                validate_transform(attrs["transform"], f"{name} transform")
            for key in ("opacity", "fill-opacity", "stroke-opacity"):
                if key in attrs:
                    validate_number(attrs[key], f"{name} {key}", minimum=0.0, maximum=1.0)

    for target, kind in refs:
        require(target in ids, f"{name}: {kind} references undefined id #{target}")
        if kind == "clip-path":
            require(ids[target] == "clipPath", f"{name}: clip-path must reference a clipPath")

    require(style_content is not None, f"{name}: math art requires its internal <style> block")
    css = style_content
    require(f".{name}{{" in css or f".{name} {{" in css, f"{name}: style must define the root class")
    require(
        "--_ink:var(--pipsy-ink" in css and "--_soft:var(--pipsy-soft" in css,
        f"{name}: internal variables must default from --pipsy-ink/--pipsy-soft",
    )
    dark = block(css, "prefers-color-scheme:dark")
    require(dark is not None, f"{name}: dark-mode block required")
    require("--_ink:var(--pipsy-ink-dark" in dark, f"{name}: dark mode must switch --_ink")
    require("--_soft:var(--pipsy-soft-dark" in dark, f"{name}: dark mode must switch --_soft")
    require("font-family" not in css and "position:" not in css, f"{name}: forbidden CSS property")

    for kf_name, kf_body in keyframe_blocks(css):
        require(kf_name.startswith(f"{name}__"), f"{name}: unprefixed keyframes {kf_name}")
        for prop, value in re.findall(r"([a-zA-Z-]+)\s*:\s*([^;{}]+)", kf_body):
            if prop in ("from", "to") or prop.endswith("%"):
                continue
            require(prop in KEYFRAME_PROPS, f"{name}: keyframes may only use {sorted(KEYFRAME_PROPS)}, got {prop}")

    animations = re.findall(r"animation\s*:\s*([^;}]+)", without_media(css))
    keyframe_names = {kf_name for kf_name, _ in keyframe_blocks(css)}
    for declaration in animations:
        require("infinite" in declaration, f"{name}: animations must loop infinitely")
        for duration in re.findall(r"(\d*\.?\d+)s", declaration):
            require(3.0 <= float(duration) <= 6.0, f"{name}: animation duration {duration}s outside 3–6 s")
        referenced = re.findall(r"math-[a-zA-Z0-9_-]*__?[a-zA-Z0-9_-]*", declaration)
        for token in referenced:
            require(token in keyframe_names or token == name, f"{name}: animation references unknown keyframes {token}")

    if animated:
        reduced = block(css, "prefers-reduced-motion:reduce")
        require(reduced is not None, f"{name}: animated art needs a prefers-reduced-motion block")
        require("animation:none" in reduced, f"{name}: reduced motion must disable animation")
    else:
        require("animation:" not in css and "@keyframes" not in css, f"{name}: static math art must not animate")


# ------------------------------------------------------------ collection data


def load_collection():
    path = ROOT / "metadata/collection.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    require(data.get("name") == "pipsy", "collection name must be pipsy")
    require(data.get("title") == "Pipsy", "collection title must be Pipsy")
    require(SEMVER.match(data.get("version", "")), "collection version must be X.Y.Z")
    require(isinstance(data.get("description"), str) and data["description"], "description required")

    palette = data.get("palette")
    expected_palette = {css: hex for hex, (css, _) in PALETTE.items()}
    require(palette == expected_palette, "collection palette must match the STYLE.md palette")

    categories = data.get("categories")
    require(isinstance(categories, list) and categories, "at least one category is required")
    category_ids = set()
    for category in categories:
        require(NAME.match(category["id"]) is not None, f"category id {category['id']!r} invalid")
        require(category["id"] not in category_ids, f"duplicate category {category['id']!r}")
        require(isinstance(category.get("label"), str) and category["label"], f"{category['id']} needs a label")
        require(
            isinstance(category.get("description"), str) and category["description"],
            f"{category['id']} needs a description",
        )
        category_ids.add(category["id"])

    illustrations = []
    previous = None
    for entry in data.get("illustrations", []):
        name = entry["name"]
        require(NAME.match(name) is not None, f"illustration name {name!r} invalid")
        require(previous is None or previous < name, "illustrations must be sorted by name")
        previous = name
        title = entry["title"]
        require(isinstance(title, str) and title, f"{name} needs a title")
        require('"' not in title and "\\" not in title, f"{name} title must avoid quotes/backslashes")
        cats = entry["categories"]
        require(isinstance(cats, list) and cats, f"{name} needs at least one category")
        for slug in cats:
            require(slug in category_ids, f"{name} references unknown category {slug!r}")
        tags = entry.get("tags", [])
        require(all(TAG.match(tag) for tag in tags), f"{name} tags must be lowercase kebab tokens")
        require(len(set(tags)) == len(tags), f"{name} has duplicate tags")
        record = {"name": name, "title": title, "categories": list(cats), "tags": list(tags)}
        if "math" in cats:
            require(isinstance(entry.get("animated"), bool), f"{name} needs animated true/false")
            require(entry.get("viewbox") in MATH_CANVASES, f"{name} needs viewbox 0 0 400 300 or 0 0 200 200")
            source = entry.get("source", "")
            require(
                source.startswith("src/math/") and source.endswith(".rs"),
                f"{name} needs a src/math/<module>.rs source",
            )
            record["animated"] = entry["animated"]
            record["viewbox"] = entry["viewbox"]
            record["source"] = source
        else:
            require(
                not {"animated", "viewbox", "source"} & set(entry),
                f"{name} has math-only registry fields outside the math category",
            )
        illustrations.append(record)

    aliases = []
    names = {item["name"] for item in illustrations}
    for alias in data.get("aliases", []):
        require(NAME.match(alias["from"]) is not None, "alias from-name invalid")
        require(alias["from"] not in names, f"alias {alias['from']!r} collides with a canonical name")
        require(alias["to"] in names, f"alias {alias['from']!r} points at unknown {alias['to']!r}")
        aliases.append(alias)

    # Manifest versions must agree with the collection version.
    package_version = json.loads((ROOT / "packages/pipsy/package.json").read_text(encoding="utf-8"))["version"]
    require(package_version == data["version"], "packages/pipsy/package.json version must match collection")
    cargo = (ROOT / "crates/pipsy/Cargo.toml").read_text(encoding="utf-8")
    cargo_version = re.search(r'^version = "([^"]+)"$', cargo, re.MULTILINE)
    require(cargo_version and cargo_version.group(1) == data["version"], "crate version must match collection")
    pyproject = (ROOT / "packages/pipsy-py/pyproject.toml").read_text(encoding="utf-8")
    pyproject_version = re.search(r'^version = "([^"]+)"$', pyproject, re.MULTILINE)
    require(
        pyproject_version and pyproject_version.group(1) == data["version"],
        "packages/pipsy-py/pyproject.toml version must match collection",
    )

    return data, illustrations, aliases, category_ids


def load_svgs(illustrations):
    directory = ROOT / "crates/pipsy/illustrations"
    files = {path.stem: path for path in sorted(directory.glob("*.svg"))}
    svg_names = {item["name"] for item in illustrations if "source" not in item}
    missing = svg_names - set(files)
    require(not missing, f"missing SVG files for: {sorted(missing)}")
    unregistered = set(files) - svg_names
    require(not unregistered, f"unregistered SVG files: {sorted(unregistered)}")

    assets = []
    by_name = {item["name"]: item for item in illustrations}
    for name, path in files.items():
        text = path.read_text(encoding="utf-8")
        validate_svg(name, text)
        assets.append({**by_name[name], "svg": text})
    for item in illustrations:
        if "source" in item:
            text = load_math_source(item)
            validate_math_svg(item, text)
            assets.append({**item, "svg": text})
    return assets


# ------------------------------------------------------------------- emission


def rust_module(assets, aliases, version):
    assets = sorted(assets, key=lambda asset: asset["name"])
    lines = ["// @generated by scripts/generate.py. Do not edit."]
    lines.append("")
    lines.append("/// All distinct illustrations, sorted by canonical name. Aliases are not counted.")
    if assets:
        lines.append("pub const ALL: &[crate::Illustration] = &[")
        for asset in assets:
            feature = asset["categories"][0]
            categories = ", ".join(f'"{slug}"' for slug in asset["categories"])
            if "source" in asset:
                svg_expr = f"crate::math::{math_module(asset['name'])}::SVG"
            else:
                svg_expr = f'include_str!("../illustrations/{asset["name"]}.svg")'
            lines.append(f"    #[cfg(feature = \"{feature}\")]")
            lines.append(
                "    crate::Illustration { "
                f'name: "{asset["name"]}", title: "{asset["title"]}", '
                f"svg: {svg_expr}, "
                f"categories: &[{categories}] "
                "},"
            )
        lines.append("];")
    else:
        lines.append("pub const ALL: &[crate::Illustration] = &[];")
    lines.append("")
    lines.append("/// Sorted canonical illustration names, aligned with `ALL`.")
    if assets:
        lines.append("pub const NAMES: &[&str] = &[")
        for asset in assets:
            lines.append(f"    #[cfg(feature = \"{asset['categories'][0]}\")]")
            lines.append(f'    "{asset["name"]}",')
        lines.append("];")
    else:
        lines.append("pub const NAMES: &[&str] = &[];")
    lines.append("")
    lines.append("/// Typed accessors, one const function per illustration. Kebab-case becomes")
    lines.append("/// snake_case; Rust keywords get an `_art` suffix (e.g. `box_art`).")
    lines.append("#[rustfmt::skip]")
    lines.append("pub mod art {")
    for asset in assets:
        fn = rust_name(asset["name"])
        lines.append(f"    /// The `{asset['name']}` illustration ({asset['title']}).")
        lines.append("    #[inline]")
        lines.append(f"    #[cfg(feature = \"{asset['categories'][0]}\")]")
        lines.append(f'    pub const fn {fn}() -> crate::Illustration {{ super::ALL[super::slot("{asset["name"]}")] }}')
    for alias in aliases:
        target = next(asset for asset in assets if asset["name"] == alias["to"])
        fn = rust_name(alias["from"])
        lines.append(f"    /// The `{alias['from']}` illustration ({target['title']}); alias of `{alias['to']}`.")
        lines.append("    #[inline]")
        lines.append(f"    #[cfg(feature = \"{target['categories'][0]}\")]")
        lines.append(f'    pub const fn {fn}() -> crate::Illustration {{ super::ALL[super::slot("{alias["to"]}")] }}')
    lines.append("}")
    if assets:
        lines.append("")
        lines.append("/// Const lower-bound index of `name` in `NAMES`; accessors pass canonical names.")
        lines.append("/// `allow(dead_code)` keeps `--no-default-features` builds warning-free.")
        lines.append("#[allow(dead_code)]")
        lines.append("pub(crate) const fn slot(name: &str) -> usize {")
        lines.append("    let mut lo = 0;")
        lines.append("    let mut hi = NAMES.len();")
        lines.append("    while lo < hi {")
        lines.append("        let mid = (lo + hi) / 2;")
        lines.append("        if name_lt(NAMES[mid], name) {")
        lines.append("            lo = mid + 1;")
        lines.append("        } else {")
        lines.append("            hi = mid;")
        lines.append("        }")
        lines.append("    }")
        lines.append("    lo")
        lines.append("}")
        lines.append("")
        lines.append("const fn name_lt(a: &str, b: &str) -> bool {")
        lines.append("    let (a, b) = (a.as_bytes(), b.as_bytes());")
        lines.append("    let mut i = 0;")
        lines.append("    while i < a.len() && i < b.len() {")
        lines.append("        if a[i] != b[i] {")
        lines.append("            return a[i] < b[i];")
        lines.append("        }")
        lines.append("        i += 1;")
        lines.append("    }")
        lines.append("    a.len() < b.len()")
        lines.append("}")
    lines.append("")
    lines.append("pub(crate) fn resolve_alias(name: &str) -> &str {")
    if aliases:
        lines.append("    match name {")
        for alias in sorted(aliases, key=lambda item: item["from"]):
            lines.append(f'        "{alias["from"]}" => "{alias["to"]}",')
        lines.append("        _ => name,")
        lines.append("    }")
    else:
        lines.append("    name")
    lines.append("}")
    return "\n".join(lines) + "\n"


def script_exports(kind, assets, aliases, version):
    """The JavaScript API, rendered for ESM, CommonJS or a browser global."""
    entries = ",\n".join(
        f"  {js(asset['name'])}: {js(asset['svg'])}" for asset in assets
    )
    registry = "const registry = {};\n" if not assets else f"const registry = {{\n{entries},\n}};\n"
    alias_entries = ",\n".join(f"  {js(alias['from'])}: {js(alias['to'])}" for alias in aliases)
    alias_map = "const aliases = {};\n" if not aliases else f"const aliases = {{\n{alias_entries},\n}};\n"
    core = f"""{registry}{alias_map}
const names = Object.freeze(Object.keys(registry).sort());
const version = {js(version)};

function get(name) {{
  if (typeof name !== 'string') return undefined;
  const key = Object.prototype.hasOwnProperty.call(aliases, name) ? aliases[name] : name;
  return Object.prototype.hasOwnProperty.call(registry, key) ? registry[key] : undefined;
}}

function element(name, options = {{}}) {{
  const svg = get(name);
  if (svg === undefined || typeof document === 'undefined') return null;
  const holder = document.createElement('template');
  holder.innerHTML = svg.trim();
  const node = holder.content.firstElementChild;
  if (!node) return null;
  const {{ size, label, className }} = options;
  if (size !== undefined) {{
    node.setAttribute('width', String(size));
    node.setAttribute('height', String(size));
  }}
  if (label) {{
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', label);
    node.removeAttribute('aria-hidden');
  }} else if (!node.hasAttribute('aria-label')) {{
    node.setAttribute('aria-hidden', 'true');
  }}
  if (className) node.setAttribute('class', className);
  return node;
}}

function create({{ selector = '[data-pipsy]', size }} = {{}}) {{
  if (typeof document === 'undefined') return 0;
  let count = 0;
  document.querySelectorAll(selector).forEach((node) => {{
    if (node.getAttribute('data-pipsy-rendered') === 'true') return;
    const label = node.getAttribute('aria-label') || undefined;
    const svg = element(node.getAttribute('data-pipsy') || '', {{ size, label }});
    if (!svg) return;
    svg.setAttribute('data-pipsy-rendered', 'true');
    node.replaceWith(svg);
    count += 1;
  }});
  return count;
}}
"""
    header = "// @generated by scripts/generate.py. Do not edit.\n"
    named_esm = "".join(
        f"export const {camel_case(asset['name'])} = get({js(asset['name'])});\n"
        for asset in assets
        if "source" in asset
    )
    named_cjs = "".join(
        f"module.exports.{camel_case(asset['name'])} = get({js(asset['name'])});\n"
        for asset in assets
        if "source" in asset
    )
    named_global = "".join(
        f"Pipsy.{camel_case(asset['name'])} = get({js(asset['name'])});\n"
        for asset in assets
        if "source" in asset
    )
    if kind == "esm":
        return header + core + named_esm + "export { names, version, get, element, create };\n"
    if kind == "global":
        return (
            header
            + "'use strict';\n"
            + "(function () {\n"
            + core
            + "globalThis.Pipsy = { names, version, get, element, create };\n"
            + named_global
            + "})();\n"
        )
    return header + "'use strict';\n" + core + "module.exports = { names, version, get, element, create };\n" + named_cjs


def typescript_types(assets, aliases):
    lookup_names = sorted({asset["name"] for asset in assets} | {alias["from"] for alias in aliases})
    if lookup_names:
        union = " |\n  ".join(js(name) for name in lookup_names)
    else:
        union = "never"
    names = (
        "/** Canonical illustration names and supported aliases. Generated from SVG sources. */\n"
        f"export type IllustrationName = {union};\n"
    )
    index = """// @generated by scripts/generate.py. Do not edit.
import type { IllustrationName } from './names';

export type { IllustrationName };
export declare const names: readonly string[];
export declare const version: string;
export declare function get(name: IllustrationName | string): string | undefined;
export interface ElementOptions {
  /** Rendered width and height; the SVG keeps its intrinsic 512 otherwise. */
  size?: number | string;
  /** Accessible label; omit it for decorative artwork. */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}
export interface CreateOptions {
  /** Selector for placeholder elements. Defaults to `[data-pipsy]`. */
  selector?: string;
  /** Default size for rendered illustrations. */
  size?: number | string;
}
export declare function element(name: IllustrationName | string, options?: ElementOptions): SVGSVGElement | null;
export declare function create(options?: CreateOptions): number;
"""
    index += "".join(
        f"/** Raw SVG markup for the `{asset['name']}` illustration. */\n"
        f"export declare const {camel_case(asset['name'])}: string;\n"
        for asset in assets
        if "source" in asset
    )
    return names, index


def package_readme(data, assets):
    names = ", ".join(f"`{asset['name']}`" for asset in assets)
    return f"""# @nour-yahyaouii/pipsy

**Big, friendly SVG illustrations for web apps. Zero runtime dependencies.**

> Generated by `scripts/generate.py` from the Rust crate sources — do not edit
> by hand. The full documentation lives in the repository README.

## Install

```sh
npm install @nour-yahyaouii/pipsy
```

## ESM / TypeScript

```js
import {{ create, get, element }} from '@nour-yahyaouii/pipsy';

create(); // renders every <i data-pipsy="rocket"></i> on the page
const svg = get('rocket'); // raw SVG string, SSR-safe; undefined if missing
const node = element('rocket', {{ size: 320, label: 'Rocket' }});
```

## CommonJS

```js
const {{ get }} = require('@nour-yahyaouii/pipsy');
```

## Plain HTML — no build step

```html
<script src="https://cdn.jsdelivr.net/npm/@nour-yahyaouii/pipsy@{data['version']}/dist/global.js"></script>
<i data-pipsy="rocket"></i>
<i data-pipsy="empty-inbox" data-size="320" aria-label="Nothing here"></i>
<script>
  Pipsy.create();
</script>
```

## Files

- `dist/index.js` / `dist/index.cjs` / `dist/index.d.ts` — the full API
- `dist/global.js` — browser global (`Pipsy`), also served by jsDelivr/unpkg
- `react.js` / `react.cjs` / `react.d.ts` — the `pipsy/react` subpath
  (`import {{ Pipsy }} from 'pipsy/react'`; React is a peer dependency)
- `illustrations/<name>.svg` — flat SVGs for `<img>`, CSS or direct fetch
- `dist/illustrations/<name>.js` — per-illustration ES modules
  (`import rocket from 'pipsy/dist/illustrations/rocket.js'`)
- `catalog.json` — names, titles, categories, tags, palette, aliases
- `pipsy.css` — the palette as CSS custom properties (`--pipsy-primary`,
  `--pipsy-accent`, `--pipsy-secondary`, `--pipsy-mint`, `--pipsy-ink`,
  `--pipsy-cream`, `--pipsy-white`, plus the math-pack `--pipsy-soft`,
  `--pipsy-skin-1..5` and dark-mode variants)

## Accessibility

Illustrations are decorative by default (`aria-hidden="true"`). When the art
carries meaning, pass a label: `element('rocket', {{ label: 'Rocket' }})` or
keep the `aria-label` on your `<i data-pipsy>` placeholder. Math-pack art
carries its own `<title>` and `role="img"`, and inline CSS theming: inline the
SVG (do not use `<img>`) when you need dark mode and theming to apply, and
render with `animate={{false}}` (or honor `prefers-reduced-motion`) to freeze
the animation on its static frame.

## The collection

{data['version']} ships {len(assets)} illustrations: {names}.

License: MIT or Apache-2.0, at your option.
"""


def pipsy_css():
    lines = [
        "/* Pipsy default palette as CSS custom properties.",
        "   Generated by scripts/generate.py. Do not edit. */",
        ":root {",
    ]
    for hex, (css, friendly) in PALETTE.items():
        lines.append(f"  {css}: {hex}; /* {friendly} */")
    lines.append(f"  --pipsy-soft: {MATH_FALLBACKS['--pipsy-soft']}; /* soft card background (math pack) */")
    for name, hex in SKINS:
        lines.append(f"  {name}: {hex}; /* skin tone */")
    lines.append("}")
    lines.append("@media (prefers-color-scheme: dark) {")
    lines.append("  :root {")
    lines.append(f"    --pipsy-ink-dark: {MATH_FALLBACKS['--pipsy-ink-dark']};")
    lines.append(f"    --pipsy-soft-dark: {MATH_FALLBACKS['--pipsy-soft-dark']};")
    lines.append("  }")
    lines.append("}")
    return "\n".join(lines) + "\n"


def python_generated_module(assets, aliases, version):
    assets = sorted(assets, key=lambda asset: asset["name"])
    css = pipsy_css()
    lines = [
        "# @generated by scripts/generate.py. Do not edit.",
        '"""Generated static illustration registry, palette and aliases."""',
        "",
        "from __future__ import annotations",
        "",
        "from types import MappingProxyType",
        "",
        "from ._types import Illustration",
        "",
        f"VERSION: str = {version!r}",
        f"CSS: str = {css!r}",
        "",
        "PALETTE: MappingProxyType[str, str] = MappingProxyType(",
        "    {",
    ]
    for hex_value, (css_var, _) in PALETTE.items():
        lines.append(f"        {css_var!r}: {hex_value!r},")
    lines.append("    }")
    lines.append(")")
    lines.append("")
    if assets:
        lines.append("ALL: tuple[Illustration, ...] = (")
        for asset in assets:
            cats = ", ".join(repr(c) for c in asset["categories"])
            if len(asset["categories"]) == 1:
                cats += ","
            tags = ", ".join(repr(t) for t in asset["tags"])
            if len(asset["tags"]) == 1:
                tags += ","
            lines.append(
                "    Illustration("
                f"name={asset['name']!r}, "
                f"title={asset['title']!r}, "
                f"svg={asset['svg']!r}, "
                f"categories=({cats}), "
                f"tags=({tags})"
                "),"
            )
        lines.append(")")
    else:
        lines.append("ALL: tuple[Illustration, ...] = ()")
    lines.append("")
    if assets:
        lines.append("NAMES: tuple[str, ...] = (")
        for asset in assets:
            lines.append(f"    {asset['name']!r},")
        lines.append(")")
    else:
        lines.append("NAMES: tuple[str, ...] = ()")
    lines.append("")
    lines.append("BY_NAME: MappingProxyType[str, Illustration] = MappingProxyType({item.name: item for item in ALL})")
    lines.append("")
    if aliases:
        lines.append("ALIASES: MappingProxyType[str, str] = MappingProxyType(")
        lines.append("    {")
        for alias in sorted(aliases, key=lambda item: item["from"]):
            lines.append(f"        {alias['from']!r}: {alias['to']!r},")
        lines.append("    }")
        lines.append(")")
    else:
        lines.append("ALIASES: MappingProxyType[str, str] = MappingProxyType({})")
    return "\n".join(lines) + "\n"


def python_art_module(assets, aliases):
    lines = [
        "# @generated by scripts/generate.py. Do not edit.",
        '"""Typed illustration accessors, one function per illustration and alias.',
        "",
        "Kebab-case becomes snake_case; Python keywords get an ``_art`` suffix",
        "(for example ``class_art`` or ``type_art``).",
        '"""',
        "",
        "from __future__ import annotations",
    ]
    if not assets:
        lines.append("")
        lines.append("__all__: list[str] = []")
        return "\n".join(lines) + "\n"

    lines.extend(
        [
            "",
            "from ._generated import BY_NAME as _BY_NAME",
            "from ._types import Illustration as _Illustration",
            "",
        ]
    )
    exported = sorted(
        [python_name(asset["name"]) for asset in assets]
        + [python_name(alias["from"]) for alias in aliases]
    )
    lines.append("__all__ = [")
    for fn in exported:
        lines.append(f"    {fn!r},")
    lines.append("]")

    for asset in assets:
        fn = python_name(asset["name"])
        lines.extend(
            [
                "",
                "",
                f"def {fn}() -> _Illustration:",
                f'    """The ``{asset["name"]}`` illustration ({asset["title"]})."""',
                f"    return _BY_NAME[{asset['name']!r}]",
            ]
        )

    for alias in sorted(aliases, key=lambda item: item["from"]):
        target = next(asset for asset in assets if asset["name"] == alias["to"])
        fn = python_name(alias["from"])
        lines.extend(
            [
                "",
                "",
                f"def {fn}() -> _Illustration:",
                f'    """The ``{alias["from"]}`` illustration ({target["title"]}); alias of ``{alias["to"]}``."""',
                f"    return _BY_NAME[{alias['to']!r}]",
            ]
        )

    return "\n".join(lines) + "\n"


def python_readme(data, assets):
    names = ", ".join(f"`{asset['name']}`" for asset in assets)
    return f"""# pipsy-py (PyPI)

**Big, friendly SVG illustrations for Python, Flask and Django. Zero runtime dependencies.**

> Generated by `scripts/generate.py` from the canonical SVG sources — do not edit
> by hand. Full documentation lives in the repository README.

## Install

```sh
pip install pipsy-py             # zero-dependency core + Jinja2-ready SafeSvg
pip install "pipsy-py[flask]"    # with Flask
pip install "pipsy-py[django]"   # with Django
```

The PyPI distribution is **`pipsy-py`** and installs the **`pipsy`** Python module.

## Python

```python
import pipsy
from pipsy import art, get, render

rocket = art.rocket()                             # typed accessor -> Illustration
scene = get("empty-inbox")                        # kebab-case lookup (aliases resolve)
markup = render("rocket", size=320, label="Ship") # HTML-safe <svg> (SafeSvg)
raw_svg = str(rocket)                             # raw 512x512 SVG markup
```

## Flask

```python
from flask import Flask, render_template_string
from pipsy.flask import Pipsy

app = Flask(__name__)
Pipsy(app)

@app.get("/")
def home():
    return render_template_string(
        \"""
        {{{{ pipsy_css() }}}}
        {{{{ pipsy("empty-inbox", size=320, label="Nothing here", class_="hero") }}}}
        <img src="{{{{ url_for('pipsy.static', filename='illustrations/pip.svg') }}}}" alt="" width="240" height="240">
        \"""
    )
```

## Django

Add `"pipsy.django"` to `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    # ...
    "django.contrib.staticfiles",
    "pipsy.django",
]
```

Use the template tags or static files in any Django template:

```django
{{% load pipsy static %}}
{{% pipsy_css %}}

{{% pipsy "empty-inbox" size=320 label="Nothing here" class="mx-auto" %}}
<img src="{{% static 'pipsy/illustrations/pip.svg' %}}" alt="" width="240" height="240">
```

## Accessibility & Security

Illustrations render as decorative (`aria-hidden="true"`) by default. Pass `label="..."`
to set `role="img"` and `aria-label`. All user-supplied attribute values are HTML-escaped
before returning `SafeSvg` / `Markup` / `SafeString`.

## The collection

{data['version']} ships {len(assets)} illustrations: {names}.

License: MIT or Apache-2.0, at your option.
"""


def build_outputs(data, illustrations, aliases, assets):
    version = data["version"]
    out = {}

    math_modules = [asset for asset in assets if "source" in asset]
    items = ["// @generated by scripts/generate.py. Do not edit."]
    for asset in math_modules:
        module = math_module(asset["name"])
        # `items.rs` is a file module, so a bare `pub mod` would resolve under
        # `src/math/items/`; pin each child to its real file in `src/math/`.
        items.append(f"/// {asset.get('title') or module} illustration.")
        items.append(f'#[path = "{module}.rs"]')
        items.append(f"pub mod {module};")
    items.append("")
    out["crates/pipsy/src/math/items.rs"] = ("\n".join(items)).encode("utf-8")

    out["crates/pipsy/src/generated.rs"] = rust_module(assets, aliases, version).encode("utf-8")
    for license in ("LICENSE-MIT", "LICENSE-APACHE"):
        payload = (ROOT / license).read_bytes()
        out[f"crates/pipsy/{license}"] = payload
        out[f"packages/pipsy/{license}"] = payload
        out[f"packages/pipsy-py/{license}"] = payload

    for asset in assets:
        payload = asset["svg"].encode("utf-8")
        out[f"packages/pipsy/illustrations/{asset['name']}.svg"] = payload
        out[f"packages/pipsy/dist/illustrations/{asset['name']}.js"] = (
            f"// @generated by scripts/generate.py. Do not edit.\nexport default {js(asset['svg'])};\n"
        ).encode("utf-8")
        out[f"packages/pipsy-py/src/pipsy/django/static/pipsy/illustrations/{asset['name']}.svg"] = payload

    out["packages/pipsy/dist/index.js"] = script_exports("esm", assets, aliases, version).encode("utf-8")
    out["packages/pipsy/dist/index.cjs"] = script_exports("cjs", assets, aliases, version).encode("utf-8")
    out["packages/pipsy/dist/global.js"] = script_exports("global", assets, aliases, version).encode("utf-8")
    names_dts, index_dts = typescript_types(assets, aliases)
    out["packages/pipsy/dist/names.d.ts"] = names_dts.encode("utf-8")
    out["packages/pipsy/dist/index.d.ts"] = index_dts.encode("utf-8")
    css_bytes = pipsy_css().encode("utf-8")
    out["packages/pipsy/pipsy.css"] = css_bytes
    out["packages/pipsy/README.md"] = package_readme(data, assets).encode("utf-8")

    out["packages/pipsy-py/src/pipsy/_generated.py"] = python_generated_module(
        assets, aliases, version
    ).encode("utf-8")
    out["packages/pipsy-py/src/pipsy/art.py"] = python_art_module(assets, aliases).encode("utf-8")
    out["packages/pipsy-py/src/pipsy/django/static/pipsy/pipsy.css"] = css_bytes
    out["packages/pipsy-py/README.md"] = python_readme(data, assets).encode("utf-8")
    for file_name in ("react.js", "react.cjs", "react.d.ts"):
        source = ROOT / "scripts/templates/react" / file_name
        require(source.exists(), f"missing react template {file_name}")
        out[f"packages/pipsy/{file_name}"] = source.read_bytes()

    alias_map = {alias["from"]: alias["to"] for alias in aliases}
    catalog = {
        "name": data["name"],
        "title": data["title"],
        "version": version,
        "description": data["description"],
        "palette": {css: hex for hex, (css, _) in PALETTE.items()},
        "categories": data["categories"],
        "illustrations": illustrations,
        "aliases": alias_map,
    }
    out["packages/pipsy/catalog.json"] = (json.dumps(catalog, indent=2) + "\n").encode("utf-8")

    index = {
        "name": data["name"],
        "title": data["title"],
        "version": version,
        "count": len(assets),
        "categories": {category["id"]: {"label": category["label"], "description": category["description"]} for category in data["categories"]},
        "illustrations": {
            asset["name"]: {"title": asset["title"], "categories": asset["categories"], "tags": asset["tags"]}
            for asset in assets
        },
        "aliases": alias_map,
    }
    out["metadata/index.json"] = (json.dumps(index, indent=2) + "\n").encode("utf-8")
    return out


def synchronize(out, check):
    drift = []
    for relative in sorted(out):
        path = ROOT / relative
        want = out[relative]
        if check:
            if not path.exists() or path.read_bytes() != want:
                drift.append(relative)
        elif path.exists() and path.read_bytes() == want:
            continue
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(want)

    for tree in MANAGED_TREES:
        directory = ROOT / tree
        if not directory.exists():
            continue
        for path in sorted(directory.rglob("*")):
            if not path.is_file():
                continue
            relative = path.relative_to(ROOT).as_posix()
            if relative in out:
                continue
            if check:
                drift.append(f"{relative} (orphan)")
            else:
                path.unlink()
    return drift


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare managed outputs instead of writing")
    args = parser.parse_args()

    data, illustrations, aliases, _ = load_collection()
    assets = load_svgs(illustrations)
    out = build_outputs(data, illustrations, aliases, assets)
    drift = synchronize(out, args.check)

    if args.check:
        if drift:
            print("Drift detected between sources and generated outputs:")
            for relative in drift:
                print(f"  - {relative}")
            print("Run `npm run generate` to regenerate.")
            return 1
        print(
            f"Checked {len(out)} managed outputs: all match. "
            f"Validated {len(assets)} illustration(s), {len(aliases)} alias(es), "
            f"{len(data['categories'])} categories."
        )
        return 0

    print(
        f"Validated {len(assets)} illustration(s), {len(aliases)} alias(es) and "
        f"{len(data['categories'])} categories; wrote {len(out)} managed files."
    )
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except ValidationError as error:
        print(f"error: {error}", file=sys.stderr)
        sys.exit(1)
