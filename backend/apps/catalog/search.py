"""Meilisearch integration for the Raya Joor product catalog."""

from __future__ import annotations

import logging
from typing import Any

import meilisearch
from django.conf import settings

from apps.core.utils import coerce_bool_token

from .models import Product, SpecAttribute
from .schemas import (
    format_number,
    get_key_specs,
    get_primary_image_url,
    get_product_spec_values,
    normalize_usage_tags,
)

logger = logging.getLogger(__name__)

INDEX_NAME = "products"

SEARCHABLE_ATTRIBUTES = [
    "title",
    "english_title",
    "brand_name",
    "category_name",
    "short_description",
]

BASE_FILTERABLE_ATTRIBUTES = [
    "category_slug",
    "brand_slug",
    "min_price_toman",
    "has_stock",
    "is_featured",
    "is_active",
    "usage_tags",
]

SORTABLE_ATTRIBUTES = ["min_price_toman", "created_at_ts", "is_featured"]

SORT_MAP = {
    "featured": ["is_featured:desc", "created_at_ts:desc"],
    "newest": ["created_at_ts:desc"],
    "price_asc": ["min_price_toman:asc"],
    "price_desc": ["min_price_toman:desc"],
}


class MeilisearchUnavailable(RuntimeError):
    """Raised when Meilisearch cannot serve a search request."""


def get_meili_client():
    """Create a Meilisearch client from Django settings."""
    client_cls = getattr(meilisearch, "Client", None) or getattr(
        meilisearch, "Meilisearch", None
    )
    if client_cls is None:
        raise MeilisearchUnavailable("Meilisearch client class is not available.")
    return client_cls(settings.MEILI_HOST, settings.MEILI_MASTER_KEY)


def get_task_uid(task: Any) -> int | None:
    if isinstance(task, dict):
        value = task.get("taskUid", task.get("uid"))
    else:
        value = getattr(task, "task_uid", None)
        if value is None:
            value = getattr(task, "uid", None)
    try:
        return int(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def wait_for_task(client: Any, task_uid: int, timeout_in_ms: int = 60000, interval_in_ms: int = 200):
    try:
        return client.wait_for_task(
            task_uid, timeout_in_ms=timeout_in_ms, interval_in_ms=interval_in_ms
        )
    except TypeError:
        return client.wait_for_task(task_uid)


def _get_field(payload: Any, key: str, default: Any = None) -> Any:
    if isinstance(payload, dict):
        return payload.get(key, default)
    return getattr(payload, key, default)


def _quote(value: str) -> str:
    escaped = str(value).replace("\\", "\\\\").replace('"', '\\"')
    return f'"{escaped}"'


def get_filterable_spec_attributes(category_slug: str | None = None) -> list[SpecAttribute]:
    queryset = SpecAttribute.objects.filter(is_filterable=True)
    if category_slug:
        queryset = queryset.filter(group__category__slug=category_slug)
    return list(
        queryset.select_related("group").order_by(
            "group__display_order", "group_id", "display_order", "id"
        )
    )


# ---------------------------------------------------------------------------
# Document serialization
# ---------------------------------------------------------------------------
def build_product_document(product: Product) -> dict[str, Any]:
    """Serialize a Product into a clean Meilisearch document."""
    specs = get_product_spec_values(product)
    document: dict[str, Any] = {
        "id": product.id,
        "slug": product.slug,
        "title": product.title,
        "english_title": product.english_title or "",
        "short_description": product.short_description or "",
        "category_slug": product.category.slug if product.category else "",
        "category_name": product.category.name if product.category else "",
        "brand_slug": product.brand.slug if product.brand else "",
        "brand_name": product.brand.name if product.brand else "",
        "min_price_toman": int(product.min_price_toman or 0),
        "has_stock": bool(product.has_stock),
        "is_featured": bool(product.is_featured),
        "is_active": bool(product.is_active),
        "usage_tags": normalize_usage_tags(product.usage_tags),
        "primary_image_url": get_primary_image_url(product),
        "created_at_ts": int(product.created_at.timestamp())
        if product.created_at
        else 0,
        "key_specs": get_key_specs(product),
    }
    for value in specs:
        attribute = value.attribute
        field_name = f"spec_{attribute.slug}"
        if attribute.data_type == SpecAttribute.DataType.BOOLEAN:
            if value.value_bool is None:
                continue
            document[field_name] = bool(value.value_bool)
        elif attribute.data_type == SpecAttribute.DataType.NUMBER:
            if value.value_number is None:
                continue
            number = float(value.value_number)
            document[field_name] = int(number) if number.is_integer() else number
        else:
            text = (value.value_text or "").strip()
            if not text:
                continue
            document[field_name] = text
    return document


# ---------------------------------------------------------------------------
# Index management
# ---------------------------------------------------------------------------
def configure_products_index(wait: bool = True) -> list[int]:
    """Apply searchable/filterable/sortable settings to the products index."""
    client = get_meili_client()
    index = client.index(INDEX_NAME)
    try:
        client.get_index(INDEX_NAME)
    except Exception:
        try:
            create_task = client.create_index(INDEX_NAME, {"primaryKey": "id"})
            create_uid = get_task_uid(create_task)
            if wait and create_uid is not None:
                wait_for_task(client, create_uid)
        except Exception:
            logger.debug("Products index already exists or could not be created.")

    spec_slugs = list(
        SpecAttribute.objects.filter(is_filterable=True)
        .values_list("slug", flat=True)
        .distinct()
    )
    filterable = list(
        dict.fromkeys(BASE_FILTERABLE_ATTRIBUTES + [f"spec_{s}" for s in spec_slugs])
    )

    task_uids: list[int] = []
    for method, values in (
        (index.update_searchable_attributes, SEARCHABLE_ATTRIBUTES),
        (index.update_filterable_attributes, filterable),
        (index.update_sortable_attributes, SORTABLE_ATTRIBUTES),
    ):
        uid = get_task_uid(method(values))
        if uid is not None:
            task_uids.append(uid)
    if wait:
        for uid in task_uids:
            wait_for_task(client, uid)
    return task_uids


def _product_for_index(product_id: int) -> Product | None:
    return (
        Product.objects.select_related("category", "brand")
        .prefetch_related(
            "images",
            "spec_values__attribute__group",
        )
        .filter(pk=product_id)
        .first()
    )


def sync_product_document(product_id: int) -> int | None:
    """Push one product to Meilisearch; remove it when inactive/deleted."""
    product = _product_for_index(product_id)
    if product is None or not product.is_active:
        delete_product_document(product_id)
        return None
    document = build_product_document(product)
    task = get_meili_client().index(INDEX_NAME).add_documents(
        [document], primary_key="id"
    )
    return get_task_uid(task)


def delete_product_document(product_id: int) -> int | None:
    try:
        task = get_meili_client().index(INDEX_NAME).delete_document(product_id)
        return get_task_uid(task)
    except Exception as exc:
        message = str(exc).lower()
        if "index_not_found" in message or "not found" in message:
            return None
        raise


# ---------------------------------------------------------------------------
# Search
# ---------------------------------------------------------------------------
def _build_spec_filter(
    attribute: SpecAttribute, raw_value: str, key: str
) -> str:
    if attribute.data_type == SpecAttribute.DataType.BOOLEAN:
        parsed = coerce_bool_token(raw_value)
        if parsed is None:
            raise MeilisearchUnavailable(f"Invalid boolean spec filter for {attribute.slug}.")
        return f"spec_{attribute.slug} = {'true' if parsed else 'false'}"
    if attribute.data_type == SpecAttribute.DataType.NUMBER:
        try:
            number = float(raw_value)
        except (TypeError, ValueError) as exc:
            raise MeilisearchUnavailable(
                f"Invalid numeric spec filter for {attribute.slug}."
            ) from exc
        return f"spec_{attribute.slug} = {format_number(number)}"
    # Raw value may be prefixed with the attribute slug ("spec_duplex:true").
    text = raw_value
    prefix = f"{key}:"
    if text.startswith(prefix):
        text = text[len(prefix) :]
    return f"spec_{attribute.slug} = {_quote(text)}"


def search_products_meili(
    *,
    query: str = "",
    category_slug: str | None = None,
    brand_slugs: list[str] | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    in_stock_only: bool = False,
    specs: dict[str, str] | None = None,
    sort: str = "featured",
    page: int = 1,
    page_size: int = 12,
) -> dict[str, Any]:
    """Execute a faceted Meilisearch query and return normalized results."""
    client = get_meili_client()
    index = client.index(INDEX_NAME)
    spec_attributes = get_filterable_spec_attributes(category_slug)
    attributes_by_slug = {attr.slug: attr for attr in spec_attributes}

    filters = ["is_active = true"]
    if category_slug:
        filters.append(f"category_slug = {_quote(category_slug)}")
    if brand_slugs:
        joined = ", ".join(_quote(brand) for brand in brand_slugs)
        filters.append(f"brand_slug IN [{joined}]")
    if min_price is not None:
        filters.append(f"min_price_toman >= {int(min_price)}")
    if max_price is not None:
        filters.append(f"min_price_toman <= {int(max_price)}")
    if in_stock_only:
        filters.append("has_stock = true")
    for raw_key, raw_value in (specs or {}).items():
        key = str(raw_key).strip()
        slug = key[len("spec_") :] if key.startswith("spec_") else key
        attribute = attributes_by_slug.get(slug)
        if attribute is None:
            raise MeilisearchUnavailable(
                f"Spec filter '{slug}' is not a filterable attribute for this category."
            )
        filters.append(_build_spec_filter(attribute, str(raw_value).strip(), key))

    facet_attributes = ["brand_slug", "category_slug", "has_stock"] + [
        f"spec_{attr.slug}" for attr in spec_attributes
    ]
    options: dict[str, Any] = {
        "filter": " AND ".join(filters),
        "facets": facet_attributes,
        "page": int(page),
        "hitsPerPage": int(page_size),
        "sort": SORT_MAP.get(sort, SORT_MAP["featured"]),
    }
    response = index.search(query or "", options)
    hits = list(_get_field(response, "hits", []) or [])
    total = _get_field(response, "totalHits", None)
    if total is None:
        total = _get_field(response, "estimatedTotalHits", len(hits))
    total = int(total or 0)

    if total == 0:
        try:
            stats = index.get_stats()
            documents = int(_get_field(stats, "numberOfDocuments", 0) or 0)
        except Exception:
            documents = 0
        if documents == 0:
            raise MeilisearchUnavailable("Products index is empty.")

    raw_facets = _get_field(response, "facetDistribution", {}) or {}
    facets: dict[str, dict[str, int]] = {}
    for facet_name, distribution in raw_facets.items():
        if isinstance(distribution, dict):
            facets[str(facet_name)] = {
                str(value): int(count) for value, count in distribution.items()
            }

    return {
        "hits": hits,
        "total": total,
        "facets": facets,
        "page": int(page),
        "page_size": int(page_size),
    }
