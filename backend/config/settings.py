"""Django settings for the Raya Joor backend (Phase 2)."""

import json
import os
from pathlib import Path

from corsheaders.defaults import default_headers
from django.urls import reverse_lazy
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Load backend/.env or the repository-root .env for local usage.
# Container environment variables (docker compose env_file) always take priority.
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")


def env_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    raw = os.getenv(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "dev-secret-key-change-in-production")
DEBUG = env_bool("DJANGO_DEBUG", True)
ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,backend")

INSTALLED_APPS = [
    "unfold",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "ninja",
    "apps.core",
    "apps.catalog",
    "apps.advisor",
    "apps.editorial",
    "apps.commerce",
    "apps.seo_ai",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Database (PostgreSQL)
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.getenv("POSTGRES_DB", "rayajoor"),
        "USER": os.getenv("POSTGRES_USER", "rayajoor"),
        "PASSWORD": os.getenv("POSTGRES_PASSWORD", "rayajoor_dev_pass"),
        "HOST": os.getenv("POSTGRES_HOST", "db"),
        "PORT": os.getenv("POSTGRES_PORT", "5432"),
        "CONN_MAX_AGE": 60,
        "OPTIONS": {"connect_timeout": 2},
    }
}

AUTH_USER_MODEL = "core.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# Internationalization
LANGUAGE_CODE = "fa"
TIME_ZONE = "Asia/Tehran"
USE_I18N = True
USE_TZ = True

# Static & media files
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# CORS
CORS_ALLOWED_ORIGINS = env_list(
    "CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
)
if DEBUG:
    for _dev_origin in ("http://localhost:3000", "http://127.0.0.1:3000"):
        if _dev_origin not in CORS_ALLOWED_ORIGINS:
            CORS_ALLOWED_ORIGINS.append(_dev_origin)
CORS_ALLOW_HEADERS = [*default_headers, "x-cart-session"]
CORS_EXPOSE_HEADERS = ["x-cart-session"]
CSRF_TRUSTED_ORIGINS = list(CORS_ALLOWED_ORIGINS)

# Redis cache (django-redis)
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": REDIS_URL,
        "OPTIONS": {
            "CLIENT_CLASS": "django_redis.client.DefaultClient",
            "SOCKET_CONNECT_TIMEOUT": 2,
            "SOCKET_TIMEOUT": 2,
        },
    }
}

# Celery
CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://redis:6379/1")
CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://redis:6379/2")
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = TIME_ZONE
CELERY_ENABLE_UTC = True
CELERY_TASK_TRACK_STARTED = True
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True

# Meilisearch
MEILI_HOST = os.getenv("MEILI_HOST", "http://meilisearch:7700")
MEILI_MASTER_KEY = os.getenv("MEILI_MASTER_KEY", "rayajoor_meili_dev_key_123456")

# LLM SEO Assistant (OpenAI-compatible: AvalAI, MetisAI, OpenRouter, OpenAI, local vLLM)
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.avalai.ir/v1")
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4o-mini")
try:
    LLM_TIMEOUT_SECONDS = max(5, int(os.getenv("LLM_TIMEOUT_SECONDS", "45") or 45))
except (TypeError, ValueError):
    LLM_TIMEOUT_SECONDS = 45


def _env_json_dict(name: str) -> dict[str, str]:
    raw = os.getenv(name, "").strip()
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except (TypeError, ValueError):
        return {}
    if not isinstance(parsed, dict):
        return {}
    return {str(key): str(value) for key, value in parsed.items()}


LLM_EXTRA_HEADERS = _env_json_dict("LLM_EXTRA_HEADERS_JSON")

# django-unfold admin
UNFOLD = {
    "SITE_TITLE": "پنل مدیریت رایا جور",
    "SITE_HEADER": "رایا جور",
    "SITE_SUBHEADER": "مدیریت فروشگاه و محتوا",
    "SITE_URL": "/",
    "SHOW_HISTORY": True,
    "SHOW_VIEW_ON_SITE": False,
    "SIDEBAR": {
        "show_search": True,
        "show_all_applications": False,
        "navigation": [
            {
                "title": "کاتالوگ",
                "separator": True,
                "items": [
                    {
                        "title": "دسته‌بندی‌ها",
                        "icon": "category",
                        "link": reverse_lazy("admin:catalog_category_changelist"),
                    },
                    {
                        "title": "برندها",
                        "icon": "label",
                        "link": reverse_lazy("admin:catalog_brand_changelist"),
                    },
                    {
                        "title": "محصولات",
                        "icon": "inventory_2",
                        "link": reverse_lazy("admin:catalog_product_changelist"),
                    },
                    {
                        "title": "واریانت‌های محصول",
                        "icon": "widgets",
                        "link": reverse_lazy("admin:catalog_productvariant_changelist"),
                    },
                    {
                        "title": "گروه‌های مشخصات",
                        "icon": "tune",
                        "link": reverse_lazy("admin:catalog_specgroup_changelist"),
                    },
                    {
                        "title": "ویژگی‌های مشخصات",
                        "icon": "list_alt",
                        "link": reverse_lazy("admin:catalog_specattribute_changelist"),
                    },
                    {
                        "title": "تصاویر محصولات",
                        "icon": "image",
                        "link": reverse_lazy("admin:catalog_productimage_changelist"),
                    },
                    {
                        "title": "مقادیر مشخصات محصولات",
                        "icon": "fact_check",
                        "link": reverse_lazy("admin:catalog_productspecvalue_changelist"),
                    },
                ],
            },
            {
                "title": "محتوا و سئو",
                "separator": True,
                "items": [
                    {
                        "title": "صفحه‌های بهترین‌ها",
                        "icon": "workspace_premium",
                        "link": reverse_lazy("admin:editorial_bestoflanding_changelist"),
                    },
                    {
                        "title": "آیتم‌های بهترین‌ها",
                        "icon": "leaderboard",
                        "link": reverse_lazy("admin:editorial_bestofitem_changelist"),
                    },
                    {
                        "title": "دسته‌بندی‌های بلاگ",
                        "icon": "folder",
                        "link": reverse_lazy("admin:editorial_blogcategory_changelist"),
                    },
                    {
                        "title": "نوشته‌های بلاگ",
                        "icon": "article",
                        "link": reverse_lazy("admin:editorial_blogpost_changelist"),
                    },
                ],
            },
            {
                "title": "فروشگاه و کاربران",
                "separator": True,
                "items": [
                    {
                        "title": "کاربران",
                        "icon": "group",
                        "link": reverse_lazy("admin:core_user_changelist"),
                    },
                    {
                        "title": "سفارش‌ها",
                        "icon": "receipt_long",
                        "link": reverse_lazy("admin:commerce_order_changelist"),
                    },
                    {
                        "title": "تراکنش‌های پرداخت",
                        "icon": "payments",
                        "link": reverse_lazy("admin:commerce_paymenttransaction_changelist"),
                    },
                    {
                        "title": "سبدهای خرید",
                        "icon": "shopping_cart",
                        "link": reverse_lazy("admin:commerce_cart_changelist"),
                    },
                    {
                        "title": "آدرس‌ها",
                        "icon": "location_on",
                        "link": reverse_lazy("admin:commerce_address_changelist"),
                    },
                ],
            },
        ],
    },
}
