"""Shared presentation and formatting helpers for the API layer."""

from __future__ import annotations

from typing import Any

from django.conf import settings

PERSIAN_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
TRUE_TOKENS = {"true", "1", "yes", "on", "بله", "دارد", "موجود"}
FALSE_TOKENS = {"false", "0", "no", "off", "خیر", "ندارد", "ناموجود"}


def relative_media_url(file_field: Any) -> str | None:
    """Return the relative media URL for an ImageField/FileField value."""
    if not file_field:
        return None
    # Be forgiving when a model instance wrapping an image field is passed.
    if not hasattr(file_field, "url") and hasattr(file_field, "image"):
        file_field = file_field.image
        if not file_field:
            return None
    try:
        return file_field.url
    except (ValueError, AttributeError):
        name = getattr(file_field, "name", None)
        if not name:
            return None
        return f"{settings.MEDIA_URL.rstrip('/')}/{str(name).lstrip('/')}"


def media_url(request: Any, file_field: Any) -> str | None:
    """Return an absolute media URL when a request is available."""
    url = relative_media_url(file_field)
    if url is None:
        return None
    if request is not None:
        try:
            return request.build_absolute_uri(url)
        except Exception:
            return url
    return url


def format_number(value: Any) -> str:
    """Format ints/floats without a trailing .0."""
    if value is None:
        return ""
    try:
        num = float(value)
    except (TypeError, ValueError):
        return str(value)
    if num.is_integer():
        return str(int(num))
    return f"{num:g}"


def coerce_bool_token(raw: Any) -> bool | None:
    """Interpret Persian/English boolean filter tokens."""
    token = str(raw).strip().lower()
    if token in TRUE_TOKENS:
        return True
    if token in FALSE_TOKENS:
        return False
    return None


def to_persian_digits(value: Any) -> str:
    return str(value).translate(PERSIAN_DIGITS)


def format_toman(value: int | float) -> str:
    """Format a Toman amount with Persian digits and thousands separators."""
    formatted = f"{int(value):,}".replace(",", "٬")
    return to_persian_digits(formatted)


def normalize_usage_tags(value: Any) -> list[str]:
    if isinstance(value, (list, tuple)):
        return [str(item) for item in value if str(item).strip()]
    return []
