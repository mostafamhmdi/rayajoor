"""Buying advisor API endpoints."""

from __future__ import annotations

from django.db.models import Count, Q
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError

from apps.catalog.models import Category
from apps.catalog.schemas import build_product_card, build_variant_schema

from .schemas import (
    AdvisorCategoryOptionSchema,
    AdvisorMatchSchema,
    AdvisorOptionsSchema,
    AdvisorRecommendResponseSchema,
    AdvisorRequestSchema,
    BudgetPresetSchema,
    UsageOptionSchema,
)
from .services import (
    USAGE_LABELS,
    USAGE_OPTIONS,
    build_budget_presets,
    recommend_products,
)

router = Router(tags=["advisor"])


@router.get("/options", response=AdvisorOptionsSchema, summary="Advisor wizard options")
def advisor_options(request: HttpRequest) -> AdvisorOptionsSchema:
    categories = (
        Category.objects.filter(is_active=True)
        .annotate(
            product_count=Count(
                "products", filter=Q(products__is_active=True), distinct=True
            )
        )
        .order_by("display_order", "name")
    )
    return AdvisorOptionsSchema(
        categories=[
            AdvisorCategoryOptionSchema(
                id=category.id,
                name=category.name,
                slug=category.slug,
                description=category.description or "",
                icon_name=category.icon_name or "",
                product_count=category.product_count,
                budget_presets=[
                    BudgetPresetSchema(**preset)
                    for preset in build_budget_presets(category.id)
                ],
            )
            for category in categories
        ],
        usages=[UsageOptionSchema(**usage) for usage in USAGE_OPTIONS],
    )


@router.post("/recommend", response=AdvisorRecommendResponseSchema, summary="Recommend products")
def advisor_recommend(
    request: HttpRequest, payload: AdvisorRequestSchema
) -> AdvisorRecommendResponseSchema:
    category_slug = (payload.category_slug or "").strip()
    category = Category.objects.filter(slug=category_slug, is_active=True).first()
    if category is None:
        raise HttpError(404, "دسته‌بندی انتخابی یافت نشد.")
    usage_tag = (payload.usage_tag or "").strip()
    if usage_tag not in USAGE_LABELS:
        raise HttpError(400, "کاربری انتخابی معتبر نیست.")

    result = recommend_products(
        category=category,
        usage_tag=usage_tag,
        min_budget_toman=payload.min_budget_toman,
        max_budget_toman=payload.max_budget_toman,
        limit=payload.limit,
    )

    matches: list[AdvisorMatchSchema] = []
    for item in result["results"]:
        product = item["product"]
        variant = item["variant"]
        matches.append(
            AdvisorMatchSchema(
                product=build_product_card(product, request),
                recommended_variant=build_variant_schema(variant) if variant else None,
                variant_id=variant.id if variant else None,
                variant_title=variant.title if variant else "",
                price_toman=item["price_toman"],
                availability_status=item["availability_status"],
                match_score=item["match_score"],
                match_reasons=item["match_reasons"],
            )
        )

    return AdvisorRecommendResponseSchema(
        category_slug=category.slug,
        category_name=category.name,
        usage_tag=usage_tag,
        usage_label=result["usage_label"],
        min_budget_toman=result["min_budget_toman"],
        max_budget_toman=result["max_budget_toman"],
        total_candidates=result["total_candidates"],
        results=matches,
    )
