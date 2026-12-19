"""Catalog, faceted search and product comparison API endpoints."""

from __future__ import annotations

import json
import logging
from collections import Counter

from django.db.models import Count, Max, Min, Q
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError

from apps.core.utils import coerce_bool_token, format_number, media_url

from .models import (
    Brand,
    Category,
    Product,
    ProductSpecValue,
    ProductVariant,
    SpecAttribute,
)
from .schemas import (
    BrandBriefSchema,
    BrandFacetSchema,
    BrandSchema,
    CategoryBriefSchema,
    CategorySchema,
    CompareGroupSchema,
    CompareProductSchema,
    CompareResponseSchema,
    CompareRowSchema,
    FacetValueSchema,
    FiltersResponseSchema,
    ProductCardSchema,
    ProductDetailSchema,
    ProductImageSchema,
    SearchResponseSchema,
    SpecAttributeFilterSchema,
    SpecGroupSchema,
    SpecValueSchema,
    build_product_card,
    build_seo,
    build_variant_schema,
    format_spec_value,
    get_product_images,
    get_product_spec_values,
    product_card_queryset,
)
from .search import search_products_meili

logger = logging.getLogger(__name__)

router = Router(tags=["catalog"])

VALID_SORTS = {"featured", "newest", "price_asc", "price_desc"}
SORT_ORDERING = {
    "featured": ("-is_featured", "-created_at", "-id"),
    "newest": ("-created_at", "-id"),
    "price_asc": ("min_price_toman", "-created_at", "id"),
    "price_desc": ("-min_price_toman", "-created_at", "id"),
}


# ---------------------------------------------------------------------------
# Query parsing helpers
# ---------------------------------------------------------------------------
def _parse_specs_query(request: HttpRequest) -> dict[str, str]:
    """Parse spec filters from `specs` (JSON or key:val) or `spec_<slug>` params."""
    specs: dict[str, str] = {}
    for key in request.GET.keys():
        if key.startswith("spec_"):
            value = (request.GET.get(key) or "").strip()
            slug = key[len("spec_") :].strip()
            if slug and value:
                specs[slug] = value
    for raw in request.GET.getlist("specs"):
        raw = (raw or "").strip()
        if not raw:
            continue
        if raw.startswith("{"):
            try:
                parsed = json.loads(raw)
            except (ValueError, TypeError):
                parsed = None
            if isinstance(parsed, dict):
                for raw_key, raw_value in parsed.items():
                    slug = str(raw_key).strip()
                    if slug.startswith("spec_"):
                        slug = slug[len("spec_") :]
                    if slug and raw_value is not None and str(raw_value).strip():
                        specs[slug] = str(raw_value).strip()
                continue
        for pair in raw.replace(";", "&").replace(",", "&").split("&"):
            if ":" not in pair:
                continue
            raw_key, raw_value = pair.split(":", 1)
            slug = raw_key.strip()
            if slug.startswith("spec_"):
                slug = slug[len("spec_") :]
            value = raw_value.strip()
            if slug and value:
                specs[slug] = value
    return specs


def _clamp_page(page: int | None, page_size: int | None) -> tuple[int, int]:
    page_number = max(1, int(page or 1))
    size = min(48, max(1, int(page_size or 12)))
    return page_number, size


def _build_category_brief(category: Category | None) -> CategoryBriefSchema:
    if category is None:
        raise HttpError(404, "دسته‌بندی مورد نظر یافت نشد.")
    return CategoryBriefSchema(
        id=category.id,
        name=category.name,
        slug=category.slug,
        description=category.description or "",
        icon_name=category.icon_name or "",
    )


def _build_brand_brief(brand: Brand, request: HttpRequest | None = None) -> BrandBriefSchema:
    return BrandBriefSchema(
        id=brand.id,
        name=brand.name,
        slug=brand.slug,
        description=brand.description or "",
        logo_url=media_url(request, brand.logo),
    )


# ---------------------------------------------------------------------------
# Categories & brands
# ---------------------------------------------------------------------------
@router.get("/categories", response=list[CategorySchema], summary="List active categories")
def list_categories(request: HttpRequest) -> list[CategorySchema]:
    categories = (
        Category.objects.filter(is_active=True)
        .annotate(
            product_count=Count(
                "products",
                filter=Q(products__is_active=True),
                distinct=True,
            )
        )
        .order_by("display_order", "name")
    )
    return [
        CategorySchema(
            id=category.id,
            name=category.name,
            slug=category.slug,
            description=category.description or "",
            icon_name=category.icon_name or "",
            product_count=category.product_count,
        )
        for category in categories
    ]


@router.get("/brands", response=list[BrandSchema], summary="List active brands")
def list_brands(request: HttpRequest, category: str | None = None) -> list[BrandSchema]:
    category_slug = (category or "").strip()
    count_filter = Q(products__is_active=True)
    if category_slug:
        count_filter &= Q(products__category__slug=category_slug)
    brands = (
        Brand.objects.filter(is_active=True)
        .annotate(product_count=Count("products", filter=count_filter, distinct=True))
        .order_by("name")
    )
    if category_slug:
        brands = brands.filter(product_count__gt=0)
    return [
        BrandSchema(
            id=brand.id,
            name=brand.name,
            slug=brand.slug,
            description=brand.description or "",
            logo_url=media_url(request, brand.logo),
            product_count=brand.product_count,
        )
        for brand in brands
    ]


# ---------------------------------------------------------------------------
# Dynamic filters
# ---------------------------------------------------------------------------
def _facet_value_for_bool(value: bool) -> tuple[str, str]:
    return ("true", "دارد") if value else ("false", "ندارد")


@router.get("/filters", response=FiltersResponseSchema, summary="Dynamic filter options")
def get_filters(request: HttpRequest, category: str | None = None) -> FiltersResponseSchema:
    category_slug = (category or "").strip() or None
    category_obj: Category | None = None
    if category_slug:
        category_obj = Category.objects.filter(slug=category_slug, is_active=True).first()
        if category_obj is None:
            raise HttpError(404, "دسته‌بندی مورد نظر یافت نشد.")

    base = Product.objects.filter(is_active=True)
    if category_obj is not None:
        base = base.filter(category=category_obj)

    brand_counts = dict(
        base.exclude(brand__slug="")
        .values_list("brand__slug")
        .annotate(count=Count("id"))
    )
    brands_qs = (
        Brand.objects.filter(is_active=True, slug__in=brand_counts.keys())
        .order_by("name")
    )
    brand_facets = [
        BrandFacetSchema(
            id=brand.id,
            name=brand.name,
            slug=brand.slug,
            product_count=int(brand_counts.get(brand.slug, 0)),
        )
        for brand in brands_qs
    ]

    price_bounds = base.filter(min_price_toman__gt=0).aggregate(
        lo=Min("min_price_toman"), hi=Max("min_price_toman")
    )
    min_price = int(price_bounds["lo"] or 0)
    max_price = int(price_bounds["hi"] or 0)

    attributes_qs = SpecAttribute.objects.filter(is_filterable=True).select_related("group")
    if category_obj is not None:
        attributes_qs = attributes_qs.filter(group__category=category_obj)
    attributes = list(
        attributes_qs.order_by(
            "group__display_order", "group_id", "display_order", "id"
        )
    )

    value_rows = (
        ProductSpecValue.objects.filter(
            product_id__in=base.values("id"), attribute__in=attributes
        )
        .values_list("attribute_id", "value_text", "value_number", "value_bool")
    )
    raw_counts: dict[int, Counter] = {}
    for attribute_id, value_text, value_number, value_bool in value_rows:
        if value_bool is not None:
            token = "true" if value_bool else "false"
        elif value_number is not None:
            token = format_number(value_number)
        else:
            token = (value_text or "").strip()
        if not token:
            continue
        raw_counts.setdefault(attribute_id, Counter())[token] += 1

    attribute_schemas: list[SpecAttributeFilterSchema] = []
    for attribute in attributes:
        counts = raw_counts.get(attribute.id, Counter())
        facet_values: list[FacetValueSchema] = []
        if attribute.data_type == SpecAttribute.DataType.BOOLEAN:
            for flag in (True, False):
                token, label = _facet_value_for_bool(flag)
                if counts.get(token):
                    facet_values.append(
                        FacetValueSchema(
                            value=token, label=label, count=int(counts[token])
                        )
                    )
        elif attribute.data_type == SpecAttribute.DataType.NUMBER:
            sorted_tokens = sorted(counts.keys(), key=lambda item: float(item))
            facet_values = [
                FacetValueSchema(
                    value=token,
                    label=f"{token} {attribute.unit}".strip(),
                    count=int(counts[token]),
                )
                for token in sorted_tokens
            ]
        else:
            sorted_tokens = sorted(counts.keys(), key=lambda item: (-counts[item], item))
            facet_values = [
                FacetValueSchema(
                    value=token, label=token, count=int(counts[token])
                )
                for token in sorted_tokens
            ]
        attribute_schemas.append(
            SpecAttributeFilterSchema(
                id=attribute.id,
                name=attribute.name,
                slug=attribute.slug,
                unit=attribute.unit or "",
                data_type=attribute.data_type,
                is_filterable=attribute.is_filterable,
                is_comparable=attribute.is_comparable,
                is_key_spec=attribute.is_key_spec,
                display_order=attribute.display_order,
                values=facet_values,
            )
        )

    # Multiple categories can share the same SpecAttribute slug (e.g. `capacity`
    # in both storage and RAM). Merge them by slug so every facet slug appears at
    # most once, matching Meilisearch's `spec_<slug>` facet structure.
    merged_schemas: list[SpecAttributeFilterSchema] = []
    schema_by_slug: dict[str, SpecAttributeFilterSchema] = {}
    values_by_slug: dict[str, dict[str, FacetValueSchema]] = {}
    unit_by_slug: dict[str, str] = {}
    for schema in attribute_schemas:
        if schema.slug not in schema_by_slug:
            schema_by_slug[schema.slug] = schema
            merged_schemas.append(schema)
            values_by_slug[schema.slug] = {
                value.value: value for value in schema.values
            }
            unit_by_slug[schema.slug] = schema.unit
            continue

        if not unit_by_slug.get(schema.slug) and schema.unit:
            unit_by_slug[schema.slug] = schema.unit
        merged_values = values_by_slug[schema.slug]
        for value in schema.values:
            current = merged_values.get(value.value)
            if current is None:
                merged_values[value.value] = value
            else:
                merged_values[value.value] = FacetValueSchema(
                    value=current.value,
                    label=current.label,
                    count=current.count + value.count,
                )

    attribute_schemas = []
    for schema in merged_schemas:
        unique_values = list(values_by_slug[schema.slug].values())
        if schema.data_type == SpecAttribute.DataType.BOOLEAN:
            bool_order = {"true": 0, "false": 1}
            unique_values.sort(key=lambda item: bool_order.get(item.value, 2))
        elif schema.data_type == SpecAttribute.DataType.NUMBER:
            def number_sort_key(item: FacetValueSchema) -> float:
                try:
                    return float(item.value)
                except ValueError:
                    return float("inf")

            unique_values.sort(key=number_sort_key)
        else:
            unique_values.sort(
                key=lambda item: (-item.count, item.label, item.value)
            )

        unit = unit_by_slug.get(schema.slug, schema.unit)
        if schema.data_type == SpecAttribute.DataType.NUMBER and unit != schema.unit:
            unique_values = [
                FacetValueSchema(
                    value=item.value,
                    label=f"{item.value} {unit}".strip(),
                    count=item.count,
                )
                for item in unique_values
            ]

        attribute_schemas.append(
            SpecAttributeFilterSchema(
                id=schema.id,
                name=schema.name,
                slug=schema.slug,
                unit=unit,
                data_type=schema.data_type,
                is_filterable=schema.is_filterable,
                is_comparable=schema.is_comparable,
                is_key_spec=schema.is_key_spec,
                display_order=schema.display_order,
                values=unique_values,
            )
        )

    return FiltersResponseSchema(
        category_slug=category_obj.slug if category_obj else None,
        category_name=category_obj.name if category_obj else None,
        brands=brand_facets,
        min_price_toman=min_price,
        max_price_toman=max_price,
        attributes=attribute_schemas,
    )


# ---------------------------------------------------------------------------
# Search with PostgreSQL fallback
# ---------------------------------------------------------------------------
def _postgres_spec_filter(
    queryset, attribute: SpecAttribute, raw_value: str
):
    value_qs = ProductSpecValue.objects.filter(attribute=attribute)
    if attribute.data_type == SpecAttribute.DataType.BOOLEAN:
        parsed = coerce_bool_token(raw_value)
        if parsed is None:
            return queryset
        value_qs = value_qs.filter(value_bool=parsed)
    elif attribute.data_type == SpecAttribute.DataType.NUMBER:
        try:
            number = float(raw_value)
        except (TypeError, ValueError):
            return queryset
        value_qs = value_qs.filter(value_number=number)
    else:
        value_qs = value_qs.filter(value_text__iexact=raw_value)
    return queryset.filter(id__in=value_qs.values("product_id"))


def _build_postgres_facets(queryset, category_slug: str | None) -> dict[str, dict[str, int]]:
    facets: dict[str, dict[str, int]] = {}
    brand_counts = dict(
        queryset.exclude(brand__slug="")
        .values_list("brand__slug")
        .annotate(count=Count("id"))
    )
    facets["brand_slug"] = {str(k): int(v) for k, v in brand_counts.items()}
    category_counts = dict(
        queryset.exclude(category__slug="")
        .values_list("category__slug")
        .annotate(count=Count("id"))
    )
    facets["category_slug"] = {str(k): int(v) for k, v in category_counts.items()}
    stock_counts = dict(
        queryset.values_list("has_stock").annotate(count=Count("id"))
    )
    facets["has_stock"] = {
        ("true" if key else "false"): int(value)
        for key, value in stock_counts.items()
        if value
    }

    attributes_qs = SpecAttribute.objects.filter(is_filterable=True)
    if category_slug:
        attributes_qs = attributes_qs.filter(group__category__slug=category_slug)
    attributes = list(attributes_qs)
    if not attributes:
        return facets

    attr_map = {attr.id: attr for attr in attributes}
    spec_counters: dict[int, Counter] = {}
    rows = (
        ProductSpecValue.objects.filter(
            product_id__in=queryset.values("id"), attribute_id__in=attr_map.keys()
        )
        .values_list("attribute_id", "value_text", "value_number", "value_bool")
    )
    for attribute_id, value_text, value_number, value_bool in rows:
        attribute = attr_map[attribute_id]
        if attribute.data_type == SpecAttribute.DataType.BOOLEAN:
            if value_bool is None:
                continue
            token = "true" if value_bool else "false"
        elif attribute.data_type == SpecAttribute.DataType.NUMBER:
            if value_number is None:
                continue
            token = format_number(value_number)
        else:
            token = (value_text or "").strip()
            if not token:
                continue
        spec_counters.setdefault(attribute_id, Counter())[token] += 1
    for attr in attributes:
        counter = spec_counters.get(attr.id)
        if counter:
            facets[f"spec_{attr.slug}"] = {
                str(token): int(count) for token, count in counter.items()
            }
    return facets


def _search_products_postgres(
    request: HttpRequest,
    *,
    q: str,
    category_slug: str | None,
    brand_slugs: list[str],
    min_price: int | None,
    max_price: int | None,
    in_stock_only: bool,
    specs: dict[str, str],
    sort: str,
    page: int,
    page_size: int,
) -> SearchResponseSchema:
    queryset = product_card_queryset().filter(is_active=True)
    if category_slug:
        queryset = queryset.filter(category__slug=category_slug)
    if brand_slugs:
        queryset = queryset.filter(brand__slug__in=brand_slugs)
    if min_price is not None:
        queryset = queryset.filter(min_price_toman__gte=min_price)
    if max_price is not None:
        queryset = queryset.filter(min_price_toman__lte=max_price)
    if in_stock_only:
        queryset = queryset.filter(has_stock=True)
    if q:
        queryset = queryset.filter(
            Q(title__icontains=q)
            | Q(english_title__icontains=q)
            | Q(short_description__icontains=q)
            | Q(brand__name__icontains=q)
            | Q(category__name__icontains=q)
        )
    for slug, raw_value in specs.items():
        attribute = SpecAttribute.objects.filter(slug=slug).first()
        if attribute is None:
            continue
        queryset = _postgres_spec_filter(queryset, attribute, raw_value)

    total = queryset.count()
    facets = _build_postgres_facets(queryset, category_slug)
    ordering = SORT_ORDERING.get(sort, SORT_ORDERING["featured"])
    offset = (page - 1) * page_size
    products = list(queryset.order_by(*ordering)[offset : offset + page_size])
    return SearchResponseSchema(
        items=[build_product_card(product, request) for product in products],
        total=total,
        page=page,
        page_size=page_size,
        facets=facets,
        engine="postgres_fallback",
    )


@router.get("/search", response=SearchResponseSchema, summary="Search and facet products")
def search_products(
    request: HttpRequest,
    q: str = "",
    category: str | None = None,
    brand: str | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    in_stock_only: bool = False,
    sort: str = "featured",
    page: int = 1,
    page_size: int = 12,
) -> SearchResponseSchema:
    query = (q or "").strip()
    category_slug = (category or "").strip() or None
    brand_slugs = [item.strip() for item in (brand or "").split(",") if item.strip()]
    sort_key = sort if sort in VALID_SORTS else "featured"
    page_number, size = _clamp_page(page, page_size)
    if min_price is not None and min_price < 0:
        min_price = 0
    if max_price is not None and max_price < 0:
        max_price = None
    if (
        min_price is not None
        and max_price is not None
        and min_price > max_price
    ):
        min_price, max_price = max_price, min_price
    specs = _parse_specs_query(request)

    try:
        result = search_products_meili(
            query=query,
            category_slug=category_slug,
            brand_slugs=brand_slugs,
            min_price=min_price,
            max_price=max_price,
            in_stock_only=in_stock_only,
            specs=specs,
            sort=sort_key,
            page=page_number,
            page_size=size,
        )
        ordered_ids: list[int] = []
        for hit in result["hits"]:
            if isinstance(hit, dict):
                try:
                    ordered_ids.append(int(hit.get("id")))
                except (TypeError, ValueError):
                    continue
        products_by_id = {
            product.id: product
            for product in product_card_queryset().filter(
                id__in=ordered_ids, is_active=True
            )
        }
        items = [
            build_product_card(products_by_id[product_id], request)
            for product_id in ordered_ids
            if product_id in products_by_id
        ]
        return SearchResponseSchema(
            items=items,
            total=int(result["total"]),
            page=page_number,
            page_size=size,
            facets=result["facets"],
            engine="meilisearch",
        )
    except Exception as exc:
        logger.warning(
            "Meilisearch search unavailable, using PostgreSQL fallback: %s", exc
        )
        return _search_products_postgres(
            request,
            q=query,
            category_slug=category_slug,
            brand_slugs=brand_slugs,
            min_price=min_price,
            max_price=max_price,
            in_stock_only=in_stock_only,
            specs=specs,
            sort=sort_key,
            page=page_number,
            page_size=size,
        )


# ---------------------------------------------------------------------------
# Lightweight product listing & detail
# ---------------------------------------------------------------------------
@router.get("/products", response=list[ProductCardSchema], summary="List products")
def list_products(
    request: HttpRequest,
    featured: bool = False,
    category: str | None = None,
    brand: str | None = None,
    in_stock: bool = False,
    limit: int = 12,
    offset: int = 0,
) -> list[ProductCardSchema]:
    queryset = product_card_queryset().filter(is_active=True)
    if featured:
        queryset = queryset.filter(is_featured=True)
    category_slug = (category or "").strip()
    if category_slug:
        queryset = queryset.filter(category__slug=category_slug)
    brand_slugs = [item.strip() for item in (brand or "").split(",") if item.strip()]
    if brand_slugs:
        queryset = queryset.filter(brand__slug__in=brand_slugs)
    if in_stock:
        queryset = queryset.filter(has_stock=True)
    size = min(48, max(1, int(limit or 12)))
    start = max(0, int(offset or 0))
    products = queryset.order_by("-is_featured", "-created_at", "-id")[start : start + size]
    return [build_product_card(product, request) for product in products]


@router.get("/products/{slug}", response=ProductDetailSchema, summary="Product detail")
def get_product(request: HttpRequest, slug: str) -> ProductDetailSchema:
    product = product_card_queryset().filter(slug=slug, is_active=True).first()
    if product is None:
        raise HttpError(404, "محصول مورد نظر یافت نشد.")

    card = build_product_card(product, request)
    images = [
        ProductImageSchema(
            id=image.id,
            url=media_url(request, image.image) or "",
            alt_text=image.alt_text or "",
            is_primary=bool(image.is_primary),
            display_order=image.display_order,
        )
        for image in get_product_images(product)
        if image.image
    ]
    variants = [
        build_variant_schema(variant)
        for variant in product.variants.filter(is_active=True).order_by(
            "-is_default", "price_toman", "id"
        )
    ]

    grouped: dict[int, SpecGroupSchema] = {}
    for spec_value in get_product_spec_values(product):
        attribute = spec_value.attribute
        group = attribute.group
        if group.id not in grouped:
            grouped[group.id] = SpecGroupSchema(
                id=group.id,
                name=group.name,
                display_order=group.display_order,
                attributes=[],
            )
        grouped[group.id].attributes.append(
            SpecValueSchema(
                attribute_id=attribute.id,
                attribute_name=attribute.name,
                slug=attribute.slug,
                unit=attribute.unit or "",
                data_type=attribute.data_type,
                value=format_spec_value(spec_value),
                is_key_spec=bool(attribute.is_key_spec),
                is_filterable=bool(attribute.is_filterable),
            )
        )
    spec_groups = sorted(
        grouped.values(), key=lambda group: (group.display_order, group.id)
    )

    related = (
        product_card_queryset()
        .filter(is_active=True, category_id=product.category_id)
        .exclude(pk=product.pk)
        .order_by("-is_featured", "-created_at", "-id")[:4]
    )
    return ProductDetailSchema(
        **card.model_dump(),
        description_markdown=product.description_markdown or "",
        images=images,
        variants=variants,
        spec_groups=spec_groups,
        category=_build_category_brief(product.category),
        brand=BrandBriefSchema(
            id=product.brand.id,
            name=product.brand.name,
            slug=product.brand.slug,
            description=product.brand.description or "",
            logo_url=media_url(request, product.brand.logo),
        ),
        seo=build_seo(product, request),
        related_products=[build_product_card(item, request) for item in related],
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


# ---------------------------------------------------------------------------
# Comparison
# ---------------------------------------------------------------------------
def _pick_compare_variant(product: Product) -> ProductVariant | None:
    variants = list(product.variants.filter(is_active=True).order_by("price_toman", "id"))
    if not variants:
        return None
    for variant in variants:
        if variant.is_default:
            return variant
    return variants[0]


def _build_compare_product(
    product: Product, request: HttpRequest
) -> tuple[CompareProductSchema, dict[int, str], dict[int, SpecAttribute]]:
    card = build_product_card(product, request)
    variant = _pick_compare_variant(product)
    if variant is not None:
        price = int(variant.price_toman)
        compare_at = variant.compare_at_price_toman
        availability = variant.availability_status
        stock_quantity = variant.stock_quantity
        variant_id = variant.id
        variant_title = variant.title
    else:
        price = int(product.min_price_toman or 0)
        compare_at = None
        availability = "in_stock" if product.has_stock else "out_of_stock"
        stock_quantity = 0
        variant_id = None
        variant_title = ""

    spec_strings: dict[int, str] = {}
    spec_attributes: dict[int, SpecAttribute] = {}
    for spec_value in get_product_spec_values(product):
        attribute = spec_value.attribute
        spec_attributes[attribute.id] = attribute
        spec_strings[attribute.id] = format_spec_value(spec_value)

    compare_product = CompareProductSchema(
        **card.model_dump(),
        default_variant_id=variant_id,
        default_variant_title=variant_title,
        price_toman=price,
        compare_at_price_toman=compare_at,
        availability_status=availability,
        stock_quantity=stock_quantity,
    )
    return compare_product, spec_strings, spec_attributes


@router.get("/compare", response=CompareResponseSchema, summary="Compare 1 to 4 products")
def compare_products(request: HttpRequest, slugs: str = "") -> CompareResponseSchema:
    slug_list: list[str] = []
    for raw in (slugs or "").split(","):
        slug = raw.strip()
        if slug and slug not in slug_list:
            slug_list.append(slug)
    if len(slug_list) < 1 or len(slug_list) > 4:
        raise HttpError(400, "برای مقایسه باید بین ۱ تا ۴ محصول انتخاب کنید.")

    products_by_slug = {
        product.slug: product
        for product in product_card_queryset().filter(slug__in=slug_list, is_active=True)
    }
    missing = [slug for slug in slug_list if slug not in products_by_slug]
    if missing:
        raise HttpError(404, f"محصول(های) مورد نظر یافت نشد: {', '.join(missing)}")

    ordered_products = [products_by_slug[slug] for slug in slug_list]
    compare_products_list: list[CompareProductSchema] = []
    per_product_specs: list[dict[int, str]] = []
    all_attributes: dict[int, SpecAttribute] = {}
    for product in ordered_products:
        compare_product, spec_strings, spec_attributes = _build_compare_product(
            product, request
        )
        compare_products_list.append(compare_product)
        per_product_specs.append(spec_strings)
        all_attributes.update(spec_attributes)

    grouped_rows: dict[int, list[CompareRowSchema]] = {}
    group_names: dict[int, str] = {}
    group_order: dict[int, tuple[int, int]] = {}
    ordered_attributes = sorted(
        all_attributes.values(),
        key=lambda attr: (
            attr.group.display_order,
            attr.group_id,
            attr.display_order,
            attr.id,
        ),
    )
    for attribute in ordered_attributes:
        if not attribute.is_comparable:
            continue
        values = [
            spec_map.get(attribute.id, "-") or "-" for spec_map in per_product_specs
        ]
        if all(value == "-" for value in values):
            continue
        group = attribute.group
        group_names[group.id] = group.name
        group_order[group.id] = (group.display_order, group.id)
        grouped_rows.setdefault(group.id, []).append(
            CompareRowSchema(
                attribute_name=attribute.name,
                unit=attribute.unit or "",
                values=values,
                has_difference=len(set(values)) > 1,
            )
        )

    spec_groups = [
        CompareGroupSchema(group_name=group_names[group_id], rows=grouped_rows[group_id])
        for group_id in sorted(
            grouped_rows.keys(), key=lambda gid: group_order.get(gid, (0, gid))
        )
        if grouped_rows[group_id]
    ]
    return CompareResponseSchema(
        products=compare_products_list,
        spec_groups=spec_groups,
    )
