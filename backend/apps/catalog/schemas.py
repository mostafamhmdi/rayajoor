"""Pydantic schemas and model-to-schema builders for the catalog API."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from django.db.models import Prefetch
from ninja import Schema
from pydantic import Field

from apps.core.utils import (
    format_number,
    media_url,
    normalize_usage_tags,
    relative_media_url,
)

from .models import Product, ProductImage, ProductSpecValue, ProductVariant


# ---------------------------------------------------------------------------
# Query helpers
# ---------------------------------------------------------------------------
def product_card_queryset():
    """Product queryset with relations needed to build cards without N+1."""
    return Product.objects.select_related("category", "brand").prefetch_related(
        Prefetch(
            "images",
            queryset=ProductImage.objects.order_by("display_order", "id"),
        ),
        Prefetch(
            "spec_values",
            queryset=ProductSpecValue.objects.select_related(
                "attribute", "attribute__group"
            ).order_by(
                "attribute__group__display_order",
                "attribute__display_order",
                "id",
            ),
        ),
    )


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class KeySpecSchema(Schema):
    name: str
    value: str
    unit: str = ""


class CategoryBriefSchema(Schema):
    id: int
    name: str
    slug: str
    description: str = ""
    icon_name: str = ""


class CategorySchema(CategoryBriefSchema):
    product_count: int = 0


class BrandBriefSchema(Schema):
    id: int
    name: str
    slug: str
    description: str = ""
    logo_url: str | None = None


class BrandSchema(BrandBriefSchema):
    product_count: int = 0


class SEOSchema(Schema):
    meta_title: str = ""
    meta_description: str = ""
    canonical_url: str = ""
    og_image_url: str | None = None
    noindex: bool = False


class ProductCardSchema(Schema):
    id: int
    slug: str
    title: str
    english_title: str = ""
    short_description: str = ""
    category_slug: str = ""
    category_name: str = ""
    brand_slug: str = ""
    brand_name: str = ""
    min_price_toman: int = 0
    has_stock: bool = False
    is_featured: bool = False
    usage_tags: list[str] = Field(default_factory=list)
    primary_image_url: str | None = None
    key_specs: list[KeySpecSchema] = Field(default_factory=list)


class ProductImageSchema(Schema):
    id: int
    url: str
    alt_text: str = ""
    is_primary: bool = False
    display_order: int = 0


class VariantSchema(Schema):
    id: int
    title: str
    sku: str
    attributes_json: dict[str, Any] = Field(default_factory=dict)
    price_toman: int
    compare_at_price_toman: int | None = None
    discount_percent: int | None = None
    stock_quantity: int = 0
    availability_status: str
    is_default: bool = False
    is_active: bool = True


class SpecValueSchema(Schema):
    attribute_id: int
    attribute_name: str
    slug: str
    unit: str = ""
    data_type: str = "text"
    value: str
    is_key_spec: bool = False
    is_filterable: bool = False


class SpecGroupSchema(Schema):
    id: int
    name: str
    display_order: int = 0
    attributes: list[SpecValueSchema] = Field(default_factory=list)


class ProductDetailSchema(ProductCardSchema):
    description_markdown: str = ""
    images: list[ProductImageSchema] = Field(default_factory=list)
    variants: list[VariantSchema] = Field(default_factory=list)
    spec_groups: list[SpecGroupSchema] = Field(default_factory=list)
    category: CategoryBriefSchema
    brand: BrandBriefSchema
    seo: SEOSchema
    related_products: list[ProductCardSchema] = Field(default_factory=list)
    created_at: datetime | None = None
    updated_at: datetime | None = None


class FacetValueSchema(Schema):
    value: str
    label: str
    count: int = 0


class BrandFacetSchema(Schema):
    id: int
    name: str
    slug: str
    product_count: int = 0


class SpecAttributeFilterSchema(Schema):
    id: int
    name: str
    slug: str
    unit: str = ""
    data_type: str = "text"
    is_filterable: bool = True
    is_comparable: bool = True
    is_key_spec: bool = False
    display_order: int = 0
    values: list[FacetValueSchema] = Field(default_factory=list)


class FiltersResponseSchema(Schema):
    category_slug: str | None = None
    category_name: str | None = None
    brands: list[BrandFacetSchema] = Field(default_factory=list)
    min_price_toman: int = 0
    max_price_toman: int = 0
    attributes: list[SpecAttributeFilterSchema] = Field(default_factory=list)


class SearchResponseSchema(Schema):
    items: list[ProductCardSchema] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 12
    facets: dict[str, dict[str, int]] = Field(default_factory=dict)
    engine: Literal["meilisearch", "postgres_fallback"] = "postgres_fallback"


class CompareProductSchema(Schema):
    id: int
    slug: str
    title: str
    english_title: str = ""
    short_description: str = ""
    category_slug: str = ""
    category_name: str = ""
    brand_slug: str = ""
    brand_name: str = ""
    min_price_toman: int = 0
    has_stock: bool = False
    is_featured: bool = False
    usage_tags: list[str] = Field(default_factory=list)
    primary_image_url: str | None = None
    key_specs: list[KeySpecSchema] = Field(default_factory=list)
    default_variant_id: int | None = None
    default_variant_title: str = ""
    price_toman: int = 0
    compare_at_price_toman: int | None = None
    availability_status: str = "out_of_stock"
    stock_quantity: int = 0


class CompareRowSchema(Schema):
    attribute_name: str
    unit: str = ""
    values: list[str] = Field(default_factory=list)
    has_difference: bool = False


class CompareGroupSchema(Schema):
    group_name: str
    rows: list[CompareRowSchema] = Field(default_factory=list)


class CompareResponseSchema(Schema):
    products: list[CompareProductSchema] = Field(default_factory=list)
    spec_groups: list[CompareGroupSchema] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Model -> schema helpers
# ---------------------------------------------------------------------------
def format_spec_value(value: ProductSpecValue) -> str:
    if value.value_bool is not None:
        return "دارد" if value.value_bool else "ندارد"
    if value.value_number is not None:
        return format_number(value.value_number)
    return (value.value_text or "").strip()


def get_product_images(product: Product) -> list[ProductImage]:
    cache = getattr(product, "_prefetched_objects_cache", {}) or {}
    if "images" in cache:
        images = list(product.images.all())
    else:
        images = list(product.images.all().order_by("display_order", "id"))
    return sorted(images, key=lambda img: (img.display_order, img.id))


def get_primary_image(product: Product) -> ProductImage | None:
    images = get_product_images(product)
    if not images:
        return None
    for image in images:
        if image.is_primary:
            return image
    return images[0]


def get_primary_image_url(product: Product, request: Any = None) -> str | None:
    """Return the relative `/media/...` URL for the product's primary image.

    Kept relative on purpose so PostgreSQL responses and Meilisearch documents
    are identical regardless of the request host (`backend:8000` internally vs
    `localhost:8000` in the browser); the frontend resolves it via
    `resolveMediaUrl` / `NEXT_PUBLIC_API_URL`.
    """
    image = get_primary_image(product)
    if image is None:
        return None
    return relative_media_url(image.image)


def get_product_spec_values(product: Product) -> list[ProductSpecValue]:
    cache = getattr(product, "_prefetched_objects_cache", {}) or {}
    if "spec_values" in cache:
        values = list(product.spec_values.all())
    else:
        values = list(
            product.spec_values.select_related("attribute", "attribute__group").all()
        )
    return sorted(
        values,
        key=lambda sv: (
            getattr(getattr(sv.attribute, "group", None), "display_order", 0),
            sv.attribute.display_order,
            sv.attribute_id,
            sv.id,
        ),
    )


def get_key_specs(product: Product) -> list[dict[str, str]]:
    specs = get_product_spec_values(product)
    key_values = [
        sv for sv in specs if sv.attribute.is_key_spec and format_spec_value(sv)
    ]
    if not key_values:
        key_values = [sv for sv in specs if format_spec_value(sv)][:4]
    return [
        {
            "name": sv.attribute.name,
            "value": format_spec_value(sv),
            "unit": sv.attribute.unit,
        }
        for sv in key_values
    ]


def build_product_card(product: Product, request: Any = None) -> ProductCardSchema:
    category = product.category
    brand = product.brand
    return ProductCardSchema(
        id=product.id,
        slug=product.slug,
        title=product.title,
        english_title=product.english_title or "",
        short_description=product.short_description or "",
        category_slug=category.slug if category else "",
        category_name=category.name if category else "",
        brand_slug=brand.slug if brand else "",
        brand_name=brand.name if brand else "",
        min_price_toman=int(product.min_price_toman or 0),
        has_stock=bool(product.has_stock),
        is_featured=bool(product.is_featured),
        usage_tags=normalize_usage_tags(product.usage_tags),
        primary_image_url=get_primary_image_url(product, request),
        key_specs=[KeySpecSchema(**item) for item in get_key_specs(product)],
    )


def build_variant_schema(variant: ProductVariant) -> VariantSchema:
    discount_percent = None
    if (
        variant.compare_at_price_toman
        and variant.compare_at_price_toman > variant.price_toman
        and variant.compare_at_price_toman > 0
    ):
        discount_percent = int(
            round(
                (variant.compare_at_price_toman - variant.price_toman)
                / variant.compare_at_price_toman
                * 100
            )
        )
    return VariantSchema(
        id=variant.id,
        title=variant.title,
        sku=variant.sku,
        attributes_json=variant.attributes_json
        if isinstance(variant.attributes_json, dict)
        else {},
        price_toman=int(variant.price_toman),
        compare_at_price_toman=variant.compare_at_price_toman,
        discount_percent=discount_percent,
        stock_quantity=variant.stock_quantity,
        availability_status=variant.availability_status,
        is_default=bool(variant.is_default),
        is_active=bool(variant.is_active),
    )


def build_seo(obj: Any, request: Any = None) -> SEOSchema:
    return SEOSchema(
        meta_title=getattr(obj, "meta_title", "") or "",
        meta_description=getattr(obj, "meta_description", "") or "",
        canonical_url=getattr(obj, "canonical_url", "") or "",
        og_image_url=media_url(request, getattr(obj, "og_image", None)),
        noindex=bool(getattr(obj, "noindex", False)),
    )
