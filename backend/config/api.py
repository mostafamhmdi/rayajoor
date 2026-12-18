"""Django Ninja API for Raya Joor (Phase 1: health endpoint only)."""

from __future__ import annotations

import urllib.request
from typing import Literal

from django.conf import settings
from django.db import connection
from django.http import HttpRequest
from django_redis import get_redis_connection
from ninja import NinjaAPI, Schema

api = NinjaAPI(
    title="Raya Joor API",
    version="1.0.0",
    description="Raya Joor (رایا جور) backend API.",
)


class HealthChecks(Schema):
    postgres: bool
    redis: bool
    meilisearch: bool


class HealthResponse(Schema):
    status: Literal["ok", "degraded"]
    service: str
    checks: HealthChecks


def check_postgres() -> bool:
    """Actively verify the PostgreSQL connection with a lightweight query."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return True
    except Exception:
        return False


def check_redis() -> bool:
    """Actively verify Redis with PING."""
    try:
        client = get_redis_connection("default")
        return bool(client.ping())
    except Exception:
        return False


def check_meilisearch() -> bool:
    """Actively verify Meilisearch via its /health endpoint (2s timeout)."""
    url = f"{settings.MEILI_HOST.rstrip('/')}/health"
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    # Bypass any proxy environment variables for internal container traffic.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(request, timeout=2) as response:
            return response.status == 200
    except Exception:
        return False


@api.get(
    "/health",
    response=HealthResponse,
    tags=["system"],
    summary="Health check",
    description="Actively checks PostgreSQL, Redis and Meilisearch.",
)
def health(request: HttpRequest) -> HealthResponse:
    checks = HealthChecks(
        postgres=check_postgres(),
        redis=check_redis(),
        meilisearch=check_meilisearch(),
    )
    all_ok = checks.postgres and checks.redis and checks.meilisearch
    return HealthResponse(
        status="ok" if all_ok else "degraded",
        service="rayajoor-backend",
        checks=checks,
    )
