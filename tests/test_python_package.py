"""Tests for the pipsy-py Python package, packaging artifacts, Flask and Django."""

from __future__ import annotations

import importlib.util
import json
import sys
import tarfile
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PY_PKG_ROOT = ROOT / "packages" / "pipsy-py"
PY_SRC = PY_PKG_ROOT / "src"
CRATE_ART = ROOT / "crates" / "pipsy" / "illustrations"

if str(PY_SRC) not in sys.path:
    sys.path.insert(0, str(PY_SRC))

import pipsy  # noqa: E402
from pipsy import Illustration, SafeSvg, art  # noqa: E402
from pipsy.art import ghost as ghost_fn, rocket as rocket_fn  # noqa: E402

def _has_modern_wheel_build() -> bool:
    if importlib.util.find_spec("setuptools") is None or importlib.util.find_spec("wheel") is None:
        return False
    import setuptools

    major = int(setuptools.__version__.split(".", 1)[0])
    return major >= 77


HAS_FLASK = importlib.util.find_spec("flask") is not None
HAS_DJANGO = importlib.util.find_spec("django") is not None
HAS_WHEEL_BUILD = _has_modern_wheel_build()


class CorePythonPackageTests(unittest.TestCase):
    def test_registry_matches_collection_metadata(self):
        collection = json.loads((ROOT / "metadata" / "collection.json").read_text("utf-8"))
        self.assertEqual(pipsy.__version__, collection["version"])
        self.assertEqual(pipsy.version, collection["version"])
        self.assertEqual(len(pipsy.ALL), len(collection["illustrations"]))
        self.assertEqual(pipsy.NAMES, tuple(item["name"] for item in collection["illustrations"]))
        self.assertEqual(pipsy.names, pipsy.NAMES)
        self.assertEqual(list(pipsy.NAMES), sorted(pipsy.NAMES))
        self.assertEqual(dict(pipsy.PALETTE), collection["palette"])

    def test_get_svg_and_aliases(self):
        self.assertIsNone(pipsy.get(""))
        self.assertIsNone(pipsy.get("Rocket"))
        self.assertIsNone(pipsy.get("not-an-illustration"))
        self.assertIsNone(pipsy.get(None))  # type: ignore[arg-type]
        self.assertIsNone(pipsy.svg("not-an-illustration"))
        self.assertIsNone(pipsy.render("not-an-illustration"))

        rocket = pipsy.get("rocket")
        self.assertIsInstance(rocket, Illustration)
        assert rocket is not None
        self.assertEqual(rocket.name, "rocket")
        self.assertEqual(rocket.title, "Rocket")
        self.assertIn("objects", rocket.categories)
        self.assertEqual(str(rocket), rocket.svg)
        self.assertEqual(rocket.__html__(), rocket.svg)
        self.assertEqual(pipsy.svg("rocket"), rocket.svg)

        # Alias resolution: `ghost` -> `not-found`
        ghost = pipsy.get("ghost")
        not_found = pipsy.get("not-found")
        self.assertIsNotNone(ghost)
        self.assertEqual(ghost, not_found)
        assert ghost is not None
        self.assertEqual(ghost.name, "not-found")

    def test_typed_art_accessors(self):
        self.assertEqual(art.rocket(), rocket_fn())
        self.assertEqual(art.rocket().name, "rocket")
        self.assertEqual(art.empty_inbox().name, "empty-inbox")
        self.assertEqual(art.ghost(), ghost_fn())
        self.assertEqual(art.ghost().name, "not-found")

    def test_render_customization_and_accessibility(self):
        # Decorative by default
        default_svg = pipsy.render("pip")
        self.assertIsInstance(default_svg, SafeSvg)
        assert default_svg is not None
        self.assertEqual(default_svg.__html__(), default_svg)
        root = ET.fromstring(default_svg)
        self.assertEqual(root.attrib["width"], "512")
        self.assertEqual(root.attrib["height"], "512")
        self.assertEqual(root.attrib["viewBox"], "0 0 512 512")
        self.assertEqual(root.attrib["aria-hidden"], "true")
        self.assertNotIn("role", root.attrib)

        # Sized + labeled + class + custom attributes
        labeled = pipsy.render(
            "rocket",
            size=320,
            label="Launch rocket",
            class_="hero-art mx-auto",
            data_testid="launch-illustration",
            id_="rocket-hero",
        )
        assert labeled is not None
        parsed = ET.fromstring(labeled)
        self.assertEqual(parsed.attrib["width"], "320")
        self.assertEqual(parsed.attrib["height"], "320")
        self.assertEqual(parsed.attrib["viewBox"], "0 0 512 512")
        self.assertEqual(parsed.attrib["role"], "img")
        self.assertEqual(parsed.attrib["aria-label"], "Launch rocket")
        self.assertNotIn("aria-hidden", parsed.attrib)
        self.assertEqual(parsed.attrib["class"], "hero-art mx-auto")
        self.assertEqual(parsed.attrib["data-testid"], "launch-illustration")
        self.assertEqual(parsed.attrib["id"], "rocket-hero")

        # Django-style `class` kwarg via dict unpacking
        django_cls = pipsy.render("pip", **{"class": "card-img"})
        assert django_cls is not None
        self.assertEqual(ET.fromstring(django_cls).attrib["class"], "card-img")

    def test_xss_attribute_escaping_and_validation(self):
        escaped = pipsy.render(
            "pip",
            label='"><script>alert(1)</script>',
            class_='x" onload="evil()',
        )
        assert escaped is not None
        self.assertNotIn("<script>", escaped)
        self.assertIn("&lt;script&gt;alert(1)&lt;/script&gt;", escaped)
        self.assertIn("x&quot; onload=&quot;evil()", escaped)
        # Must still parse as valid XML with exact literal attribute strings
        parsed = ET.fromstring(escaped)
        self.assertEqual(parsed.attrib["aria-label"], '"><script>alert(1)</script>')
        self.assertEqual(parsed.attrib["class"], 'x" onload="evil()')

        # Invalid attribute names must be rejected
        for bad_attr in ("onclick=alert(1)", "bad name", 'bad"attr', "123invalid", ""):
            with self.assertRaises(ValueError):
                pipsy.render("pip", **{bad_attr: "x"})

        # Concatenating SafeSvg with plain untrusted str drops SafeSvg wrapper
        combined = escaped + "<script>bad()</script>"
        self.assertIs(type(combined), str)
        self.assertFalse(hasattr(combined, "__html__"))

    def test_css_tag_and_static_files_match_sources(self):
        style = pipsy.css_tag()
        self.assertIsInstance(style, SafeSvg)
        self.assertTrue(style.startswith("<style>\n"))
        self.assertTrue(style.endswith("</style>"))
        self.assertIn("--pipsy-primary: #FF8A5B", style)

        static = pipsy.static_dir()
        self.assertEqual(
            (static / "pipsy.css").read_bytes(),
            (ROOT / "packages" / "pipsy" / "pipsy.css").read_bytes(),
        )
        source_svgs = sorted(CRATE_ART.glob("*.svg"))
        self.assertGreaterEqual(len(source_svgs), 12)
        for src_file in source_svgs:
            copied = static / "illustrations" / src_file.name
            self.assertTrue(copied.is_file(), f"missing static SVG {src_file.name}")
            self.assertEqual(src_file.read_bytes(), copied.read_bytes())


@unittest.skipUnless(HAS_WHEEL_BUILD, "setuptools>=77 and wheel not installed")
class WheelAndSdistBuildTests(unittest.TestCase):
    def test_wheel_and_sdist_package_all_assets_and_metadata(self):
        import os
        import shutil
        from setuptools import build_meta

        old_cwd = Path.cwd()
        with tempfile.TemporaryDirectory() as tmp:
            pkg_copy = Path(tmp) / "pkg"
            dist_dir = Path(tmp) / "dist"
            dist_dir.mkdir()
            shutil.copytree(
                PY_PKG_ROOT,
                pkg_copy,
                ignore=shutil.ignore_patterns("build", "dist", "*.egg-info", "__pycache__"),
            )
            os.chdir(pkg_copy)
            try:
                whl_name = build_meta.build_wheel(str(dist_dir))
                sdist_name = build_meta.build_sdist(str(dist_dir))
            finally:
                os.chdir(old_cwd)

            whl_path = dist_dir / whl_name
            sdist_path = dist_dir / sdist_name
            self.assertTrue(whl_path.is_file())
            self.assertTrue(sdist_path.is_file())

            with zipfile.ZipFile(whl_path) as zf:
                whl_entries = set(zf.namelist())
                for expected in (
                    "pipsy/__init__.py",
                    "pipsy/_generated.py",
                    "pipsy/_types.py",
                    "pipsy/art.py",
                    "pipsy/flask.py",
                    "pipsy/py.typed",
                    "pipsy/django/__init__.py",
                    "pipsy/django/apps.py",
                    "pipsy/django/templatetags/pipsy.py",
                    "pipsy/django/static/pipsy/pipsy.css",
                    "pipsy/django/static/pipsy/illustrations/rocket.svg",
                    "pipsy/django/static/pipsy/illustrations/pip.svg",
                ):
                    self.assertIn(expected, whl_entries)

                metadata_files = [n for n in whl_entries if n.endswith("/METADATA")]
                self.assertEqual(len(metadata_files), 1)
                metadata_text = zf.read(metadata_files[0]).decode("utf-8")
                self.assertIn("Name: pipsy-py", metadata_text)
                self.assertIn(
                    "309249434+alphaa-pixel@users.noreply.github.com",
                    metadata_text,
                )
                self.assertNotIn("arena-agent", metadata_text)

            with tarfile.open(sdist_path, "r:gz") as tf:
                sdist_entries = set(tf.getnames())
                self.assertTrue(any(n.endswith("/LICENSE-MIT") for n in sdist_entries))
                self.assertTrue(any(n.endswith("/LICENSE-APACHE") for n in sdist_entries))
                self.assertTrue(any(n.endswith("/README.md") for n in sdist_entries))
                self.assertTrue(
                    any(
                        n.endswith("/src/pipsy/django/static/pipsy/illustrations/rocket.svg")
                        for n in sdist_entries
                    )
                )


@unittest.skipUnless(HAS_FLASK, "Flask not installed in active interpreter")
class FlaskIntegrationTests(unittest.TestCase):
    def test_flask_extension_templates_and_static_blueprint(self):
        from flask import Flask, render_template_string
        from jinja2 import Environment
        from pipsy.flask import Pipsy, init_jinja

        app = Flask(__name__)
        ext = Pipsy()
        ext.init_app(app)
        self.assertIs(app.extensions["pipsy"], ext)

        @app.get("/")
        def index():
            return render_template_string(
                "{{ pipsy_css() }}"
                '{{ pipsy("empty-inbox", size=280, label="Nothing <here>", class_="empty") }}'
                '{{ pipsy("ghost", size=120) }}'
                '{{ pipsy("unknown-name") }}'
                "<link href=\"{{ url_for('pipsy.static', filename='pipsy.css') }}\">"
                "<img src=\"{{ url_for('pipsy.static', filename='illustrations/pip.svg') }}\">"
            )

        client = app.test_client()
        res = client.get("/")
        self.assertEqual(res.status_code, 200)
        body = res.get_data(as_text=True)
        self.assertIn("<style>\n/* Pipsy default palette", body)
        self.assertIn('<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280"', body)
        self.assertIn('aria-label="Nothing &lt;here&gt;"', body)
        self.assertIn('class="empty"', body)
        self.assertNotIn("None", body)

        # Static blueprint serves CSS and SVG files directly
        css_res = client.get("/_pipsy/static/pipsy.css")
        self.assertEqual(css_res.status_code, 200)
        self.assertIn("--pipsy-primary: #FF8A5B", css_res.get_data(as_text=True))
        css_res.close()

        svg_res = client.get("/_pipsy/static/illustrations/pip.svg")
        self.assertEqual(svg_res.status_code, 200)
        self.assertIn('viewBox="0 0 512 512"', svg_res.get_data(as_text=True))
        svg_res.close()

        # Strict mode raises KeyError on unknown illustration
        app.config["PIPSY_STRICT"] = True
        with app.app_context():
            with self.assertRaises(KeyError):
                render_template_string('{{ pipsy("missing-art") }}')

        # Standalone Jinja2 environment
        env = Environment(autoescape=True)
        init_jinja(env)
        rendered = env.from_string('{{ pipsy("rocket", size=200) }}').render()
        self.assertTrue(rendered.startswith('<svg xmlns="http://www.w3.org/2000/svg" width="200"'))


@unittest.skipUnless(HAS_DJANGO, "Django not installed in active interpreter")
class DjangoIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import django
        from django.conf import settings

        if not settings.configured:
            settings.configure(
                INSTALLED_APPS=[
                    "django.contrib.staticfiles",
                    "pipsy.django",
                ],
                STATIC_URL="/static/",
                TEMPLATES=[
                    {
                        "BACKEND": "django.template.backends.django.DjangoTemplates",
                        "DIRS": [],
                        "APP_DIRS": True,
                        "OPTIONS": {},
                    }
                ],
            )
            django.setup()

    def test_django_template_tags_and_staticfiles(self):
        from django.contrib.staticfiles import finders
        from django.template import Context, Template
        from django.test import override_settings

        tpl = Template(
            "{% load pipsy static %}"
            "{% pipsy_css %}"
            '{% pipsy "empty-inbox" size=300 label="Zero <items>" class="mx-auto" data_state="empty" %}'
            '{% pipsy "ghost" size=128 as ghost_svg %}{{ ghost_svg }}'
            '{% pipsy "does-not-exist" %}'
            "<img src=\"{% static 'pipsy/illustrations/rocket.svg' %}\">"
        )
        html_out = tpl.render(Context({}))
        self.assertIn("<style>\n/* Pipsy default palette", html_out)
        self.assertIn('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"', html_out)
        self.assertIn('aria-label="Zero &lt;items&gt;"', html_out)
        self.assertIn('class="mx-auto"', html_out)
        self.assertIn('data-state="empty"', html_out)
        self.assertIn('width="128"', html_out)
        self.assertIn('/static/pipsy/illustrations/rocket.svg', html_out)
        self.assertNotIn("None", html_out)

        # AppDirectoriesFinder locates CSS and SVG assets for collectstatic
        self.assertIsNotNone(finders.find("pipsy/pipsy.css"))
        self.assertIsNotNone(finders.find("pipsy/illustrations/rocket.svg"))

        # Strict mode via Django settings or tag kwarg
        with override_settings(PIPSY_STRICT=True):
            with self.assertRaises(KeyError):
                Template('{% load pipsy %}{% pipsy "nope" %}').render(Context({}))


if __name__ == "__main__":
    unittest.main()
