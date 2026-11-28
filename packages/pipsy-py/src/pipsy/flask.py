"""Flask and Jinja2 integration for Pipsy illustrations.

Usage::

    from flask import Flask
    from pipsy.flask import Pipsy

    app = Flask(__name__)
    Pipsy(app)

In Jinja2 templates::

    {{ pipsy_css() }}
    {{ pipsy("rocket", size=320, label="Launch", class_="hero") }}
    <img src="{{ url_for('pipsy.static', filename='illustrations/pip.svg') }}" alt="">
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from . import NAMES, css_tag, render as render_illustration, static_dir
from ._types import SafeSvg

if TYPE_CHECKING:
    from flask import Flask
    from jinja2 import Environment

try:
    from markupsafe import Markup as _Markup
except ImportError:  # pragma: no cover - fallback when used without markupsafe
    _Markup = SafeSvg  # type: ignore[misc,assignment]


def _make_template_helper(*, strict_default: bool = False, app: Any = None):
    def pipsy_helper(
        name: str,
        *,
        size: int | str | None = None,
        label: str | None = None,
        class_name: str | None = None,
        strict: bool | None = None,
        **attrs: str | int | float | bool | None,
    ) -> Any:
        markup = render_illustration(
            name,
            size=size,
            label=label,
            class_name=class_name,
            **attrs,
        )
        if markup is None:
            is_strict = strict
            if is_strict is None:
                is_strict = (
                    bool(app.config.get("PIPSY_STRICT", strict_default))
                    if app is not None
                    else strict_default
                )
            if is_strict:
                raise KeyError(f"Unknown Pipsy illustration: {name!r}")
            return _Markup("")
        return _Markup(markup)

    return pipsy_helper


def _pipsy_css_helper() -> Any:
    return _Markup(css_tag())


def init_jinja(env: Environment, *, strict: bool = False) -> None:
    """Register ``pipsy``, ``pipsy_css`` and ``pipsy_names`` globals on a Jinja2 Environment."""
    env.globals["pipsy"] = _make_template_helper(strict_default=strict)
    env.globals["pipsy_css"] = _pipsy_css_helper
    env.globals["pipsy_names"] = NAMES


class Pipsy:
    """Flask extension registering Jinja2 globals and optional static asset Blueprint."""

    def __init__(
        self,
        app: Flask | None = None,
        *,
        strict: bool = False,
        register_blueprint: bool = True,
        static_url_path: str = "/_pipsy/static",
    ) -> None:
        self.strict = strict
        self.register_blueprint = register_blueprint
        self.static_url_path = static_url_path
        if app is not None:
            self.init_app(
                app,
                strict=strict,
                register_blueprint=register_blueprint,
                static_url_path=static_url_path,
            )

    def init_app(
        self,
        app: Flask,
        *,
        strict: bool | None = None,
        register_blueprint: bool | None = None,
        static_url_path: str | None = None,
    ) -> None:
        """Bind Pipsy template globals and static Blueprint onto ``app``."""
        from flask import Blueprint

        effective_strict = self.strict if strict is None else strict
        effective_bp = self.register_blueprint if register_blueprint is None else register_blueprint
        effective_url_path = (
            self.static_url_path if static_url_path is None else static_url_path
        )

        app.extensions["pipsy"] = self
        app.jinja_env.globals["pipsy"] = _make_template_helper(
            strict_default=effective_strict,
            app=app,
        )
        app.jinja_env.globals["pipsy_css"] = _pipsy_css_helper
        app.jinja_env.globals["pipsy_names"] = NAMES

        if effective_bp and "pipsy" not in app.blueprints:
            blueprint = Blueprint(
                "pipsy",
                __name__,
                static_folder=str(static_dir()),
                static_url_path=effective_url_path,
            )
            app.register_blueprint(blueprint)


__all__ = ["Pipsy", "init_jinja"]
