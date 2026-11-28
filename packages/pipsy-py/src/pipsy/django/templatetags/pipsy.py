"""Django template tags for rendering Pipsy SVG illustrations and CSS palette.

Usage::

    {% load pipsy %}
    {% pipsy_css %}
    {% pipsy "empty-inbox" size=320 label="Nothing here" class="mx-auto" %}
"""

from __future__ import annotations

from django import template
from django.conf import settings
from django.utils.safestring import SafeString, mark_safe

from ... import css_tag, render as render_illustration

register = template.Library()


@register.simple_tag(name="pipsy")
def pipsy_tag(
    name: str,
    *,
    size: int | str | None = None,
    label: str | None = None,
    class_name: str | None = None,
    strict: bool | None = None,
    **attrs: str | int | float | bool | None,
) -> SafeString:
    """Render a Pipsy illustration inline as safe ``<svg>`` markup."""
    markup = render_illustration(
        name,
        size=size,
        label=label,
        class_name=class_name,
        **attrs,
    )
    if markup is None:
        is_strict = getattr(settings, "PIPSY_STRICT", False) if strict is None else strict
        if is_strict:
            raise KeyError(f"Unknown Pipsy illustration: {name!r}")
        return mark_safe("")
    return mark_safe(str(markup))


@register.simple_tag(name="pipsy_css")
def pipsy_css_tag() -> SafeString:
    """Render an inline ``<style>`` element defining the Pipsy palette variables."""
    return mark_safe(str(css_tag()))
