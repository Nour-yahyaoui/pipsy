"""Big, friendly SVG illustrations for Python, Flask and Django.

Zero runtime dependencies. Every illustration is embedded as validated static
SVG markup and exposed through typed ``pipsy.art`` accessors, ``pipsy.get()``
lookup, ``pipsy.render()`` HTML-safe customization, plus optional ``pipsy.flask``
and ``pipsy.django`` framework integrations.
"""

from __future__ import annotations

from pathlib import Path

from . import art
from ._generated import ALIASES, ALL, BY_NAME, CSS, NAMES, PALETTE, VERSION
from ._types import Illustration, SafeSvg

__version__ = VERSION
version = VERSION
names = NAMES

__all__ = [
    "ALL",
    "CSS",
    "Illustration",
    "NAMES",
    "PALETTE",
    "SafeSvg",
    "__version__",
    "art",
    "css_tag",
    "get",
    "names",
    "render",
    "static_dir",
    "svg",
    "version",
]


def get(name: str) -> Illustration | None:
    """Look up an illustration by exact kebab-case name or alias."""
    if not isinstance(name, str):
        return None
    canonical = ALIASES.get(name, name)
    return BY_NAME.get(canonical)


def svg(name: str) -> str | None:
    """Return the raw 512x512 SVG string for ``name`` (or ``None`` if unknown)."""
    item = get(name)
    return item.svg if item is not None else None


def render(
    name: str,
    *,
    size: int | str | None = None,
    label: str | None = None,
    class_name: str | None = None,
    **attrs: str | int | float | bool | None,
) -> SafeSvg | None:
    """Render an illustration as HTML-safe ``<svg>`` markup (or ``None`` if unknown)."""
    item = get(name)
    if item is None:
        return None
    return item.render(size=size, label=label, class_name=class_name, **attrs)


def css_tag() -> SafeSvg:
    """Return an inline ``<style>`` tag defining the Pipsy CSS custom properties."""
    return SafeSvg(f"<style>\n{CSS}</style>")


def static_dir() -> Path:
    """Return the filesystem directory containing ``pipsy.css`` and ``illustrations/*.svg``."""
    return Path(__file__).resolve().parent / "django" / "static" / "pipsy"
