"""Core types and safe SVG rendering helpers for Pipsy."""

from __future__ import annotations

import html
import re
from dataclasses import dataclass
from typing import Mapping

_ATTR_NAME_RE = re.compile(r"^[a-zA-Z][a-zA-Z0-9:.-]*$")
_OPEN_ATTR_RE = re.compile(r'([a-zA-Z_:][a-zA-Z0-9_.:-]*)="([^"]*)"')


class SafeSvg(str):
    """HTML-safe SVG string implementing the ``__html__`` protocol.

    Recognized as pre-escaped markup by Jinja2, MarkupSafe, Flask and Django
    without requiring any third-party dependency at import time. Concatenating
    or formatting with plain strings intentionally returns a plain ``str`` so
    untrusted text cannot inherit safe-HTML status.
    """

    __slots__ = ()

    def __html__(self) -> SafeSvg:
        return self


def _normalize_attr_name(name: str) -> str:
    cleaned = name[:-1] if name.endswith("_") and len(name) > 1 else name
    cleaned = cleaned.replace("_", "-")
    if not _ATTR_NAME_RE.match(cleaned):
        raise ValueError(f"invalid SVG attribute name: {name!r}")
    return cleaned


def render_svg(
    svg_markup: str,
    *,
    size: int | str | None = None,
    label: str | None = None,
    class_name: str | None = None,
    attrs: Mapping[str, str | int | float | bool | None] | None = None,
) -> SafeSvg:
    """Render an embedded SVG with optional sizing, accessibility and attributes."""
    end = svg_markup.find(">")
    if not svg_markup.startswith("<svg") or end == -1:
        raise ValueError("expected valid <svg> root element")

    open_tag = svg_markup[:end]
    rest = svg_markup[end:]
    tag_attrs: dict[str, str] = dict(_OPEN_ATTR_RE.findall(open_tag))

    raw_attrs = dict(attrs) if attrs else {}
    resolved_class = class_name
    for alias in ("class_", "class"):
        candidate = raw_attrs.pop(alias, None)
        if resolved_class is None and candidate not in (None, False, ""):
            resolved_class = str(candidate)

    if size is not None:
        size_str = str(size)
        tag_attrs["width"] = size_str
        tag_attrs["height"] = size_str

    if resolved_class:
        tag_attrs["class"] = str(resolved_class)

    normalized_extra: dict[str, str] = {}
    for raw_key, raw_value in raw_attrs.items():
        key = _normalize_attr_name(raw_key)
        if raw_value is None or raw_value is False:
            tag_attrs.pop(key, None)
            continue
        if raw_value is True:
            normalized_extra[key] = "true" if key.startswith(("aria-", "data-")) else ""
        else:
            normalized_extra[key] = str(raw_value)

    if label:
        tag_attrs["role"] = normalized_extra.pop("role", "img")
        tag_attrs["aria-label"] = str(label)
        tag_attrs.pop("aria-hidden", None)
        normalized_extra.pop("aria-hidden", None)

    tag_attrs.update(normalized_extra)

    if "aria-label" not in tag_attrs and "aria-labelledby" not in tag_attrs:
        tag_attrs.setdefault("aria-hidden", "true")

    serialized = " ".join(
        f'{key}="{html.escape(value, quote=True)}"' for key, value in tag_attrs.items()
    )
    return SafeSvg(f"<svg {serialized}{rest}")


@dataclass(frozen=True, slots=True)
class Illustration:
    """An immutable illustration backed by embedded static SVG data."""

    name: str
    title: str
    svg: str
    categories: tuple[str, ...]
    tags: tuple[str, ...] = ()

    def __str__(self) -> str:
        return self.svg

    def __html__(self) -> str:
        return self.svg

    def render(
        self,
        *,
        size: int | str | None = None,
        label: str | None = None,
        class_name: str | None = None,
        **attrs: str | int | float | bool | None,
    ) -> SafeSvg:
        """Return HTML-safe SVG markup customized with size, label or attributes."""
        return render_svg(
            self.svg,
            size=size,
            label=label,
            class_name=class_name,
            attrs=attrs,
        )
