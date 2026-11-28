"""Django app integration for Pipsy illustrations.

Add ``"pipsy.django"`` to ``INSTALLED_APPS`` to enable ``{% load pipsy %}``
template tags and ``django.contrib.staticfiles`` discovery of
``pipsy/pipsy.css`` and ``pipsy/illustrations/<name>.svg``.
"""

default_app_config = "pipsy.django.apps.PipsyConfig"
