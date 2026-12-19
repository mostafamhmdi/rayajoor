"""Deterministic database scoring engine for the buying advisor."""

from __future__ import annotations

import math
from typing import Any

from django.db.models import Prefetch

from apps.catalog.models import Product, ProductVariant
from apps.catalog.schemas import product_card_queryset
from apps.core.utils import format_toman, normalize_usage_tags

USAGE_OPTIONS: list[dict[str, str]] = [
    {"key": "programming", "label": "برنامه‌نویسی و کدنویسی", "icon": "code"},
    {"key": "gaming", "label": "گیمینگ و بازی", "icon": "sports_esports"},
    {"key": "office", "label": "اداری و روزمره", "icon": "business_center"},
    {"key": "design", "label": "طراحی و تدوین", "icon": "palette"},
    {"key": "student", "label": "دانشجویی و آموزشی", "icon": "school"},
    {"key": "home", "label": "خانگی", "icon": "home"},
]

USAGE_LABELS: dict[str, str] = {item["key"]: item["label"] for item in USAGE_OPTIONS}


# ---------------------------------------------------------------------------
# Budget presets
# ---------------------------------------------------------------------------
def _nice_price(value: int) -> int:
    if value <= 0:
        return 0
    step = 100_000 if value < 2_000_000 else 500_000
    return int(math.ceil(value / step) * step)


def build_budget_presets(category_id: int) -> list[dict[str, Any]]:
    prices = sorted(
        Product.objects.filter(
            category_id=category_id, is_active=True, min_price_toman__gt=0
        ).values_list("min_price_toman", flat=True)
    )
    if not prices:
        return []

    def pick(fraction: float) -> int:
        index = int(round((len(prices) - 1) * fraction))
        index = max(0, min(len(prices) - 1, index))
        return int(prices[index])

    low = _nice_price(pick(0.35)) or _nice_price(prices[0])
    high = _nice_price(pick(0.72)) or _nice_price(prices[-1])
    if high <= low:
        high = _nice_price(prices[-1])
    if high <= low:
        high = low + 500_000

    return [
        {
            "label": f"تا {format_toman(low)} تومان",
            "min_toman": 0,
            "max_toman": low,
        },
        {
            "label": f"{format_toman(low)} تا {format_toman(high)} تومان",
            "min_toman": low,
            "max_toman": high,
        },
        {
            "label": f"بیش از {format_toman(high)} تومان",
            "min_toman": high,
            "max_toman": None,
        },
    ]


# ---------------------------------------------------------------------------
# Scoring
# ---------------------------------------------------------------------------
def pick_recommended_variant(
    variants: list[ProductVariant],
    min_budget: int | None,
    max_budget: int | None,
) -> ProductVariant | None:
    active = [variant for variant in variants if variant.is_active]
    if not active:
        return None
    in_stock = [
        variant
        for variant in active
        if variant.availability_status == ProductVariant.AvailabilityStatus.IN_STOCK
        and variant.stock_quantity > 0
    ]
    pool = (
        in_stock
        or [
            variant
            for variant in active
            if variant.availability_status == ProductVariant.AvailabilityStatus.IN_STOCK
        ]
        or active
    )
    if min_budget is not None or max_budget is not None:
        fitting = [
            variant
            for variant in pool
            if (min_budget is None or variant.price_toman >= min_budget)
            and (max_budget is None or variant.price_toman <= max_budget)
        ]
        if fitting:
            pool = fitting
    defaults = [variant for variant in pool if variant.is_default]
    if defaults:
        return min(defaults, key=lambda variant: (variant.price_toman, variant.id))
    return min(pool, key=lambda variant: (variant.price_toman, variant.id))


def _score_budget(
    price: int, min_budget: int | None, max_budget: int | None
) -> tuple[float, list[str]]:
    if min_budget is None and max_budget is None:
        return 15.0, []
    in_range = (min_budget is None or price >= min_budget) and (
        max_budget is None or price <= max_budget
    )
    if in_range:
        return 22.0, ["متناسب با بودجه انتخابی"]
    if max_budget is not None and price > max_budget:
        ratio = (price - max_budget) / max_budget if max_budget > 0 else 1.0
        if ratio <= 0.15:
            return 14.0, ["کمی بالاتر از سقف بودجه، اما ارزشمند"]
        if ratio <= 0.35:
            return 8.0, ["نزدیک به محدوده بودجه انتخابی"]
        return 0.0, []
    if min_budget is not None and price < min_budget:
        ratio = (min_budget - price) / min_budget if min_budget > 0 else 0.0
        if ratio <= 0.2:
            return 16.0, ["کمی پایین‌تر از کف بودجه انتخابی"]
        if ratio <= 0.45:
            return 10.0, ["نزدیک به محدوده بودجه انتخابی"]
        return 4.0, ["گزینه اقتصادی‌تر از بودجه انتخابی"]
    return 8.0, []


def recommend_products(
    *,
    category,
    usage_tag: str,
    min_budget_toman: int | None = None,
    max_budget_toman: int | None = None,
    limit: int = 4,
) -> dict[str, Any]:
    """Rank in-category products for a usage tag and optional Toman budget."""
    usage_label = USAGE_LABELS.get(usage_tag, usage_tag)
    low = min_budget_toman if min_budget_toman is not None and min_budget_toman > 0 else None
    high = max_budget_toman if max_budget_toman is not None and max_budget_toman > 0 else None
    if low is not None and high is not None and low > high:
        low, high = high, low

    products = list(
        product_card_queryset()
        .filter(is_active=True, category=category)
        .prefetch_related(
            Prefetch(
                "variants",
                queryset=ProductVariant.objects.order_by("-is_default", "price_toman", "id"),
            )
        )
    )

    candidates: list[dict[str, Any]] = []
    for product in products:
        variants = list(product.variants.all())
        variant = pick_recommended_variant(variants, low, high)
        price = int(variant.price_toman) if variant else int(product.min_price_toman or 0)
        availability = (
            variant.availability_status if variant else "out_of_stock"
        )
        variant_in_stock = bool(
            variant
            and availability == ProductVariant.AvailabilityStatus.IN_STOCK
            and variant.stock_quantity > 0
        )
        has_stock = variant_in_stock or (variant is None and bool(product.has_stock))
        usage_tags = normalize_usage_tags(product.usage_tags)
        usage_match = usage_tag in usage_tags

        score = 20.0  # strict category match
        reasons: list[str] = []
        if has_stock:
            score += 25.0
            reasons.append("موجود و آماده ارسال")
        else:
            reasons.append("موجودی محدود؛ قبل از خرید استعلام بگیرید")
        if usage_match:
            score += 25.0
            reasons.append(f"مناسب برای {usage_label}")

        budget_score, budget_reasons = _score_budget(price, low, high)
        score += budget_score
        reasons.extend(budget_reasons)

        if product.is_featured:
            score += 10.0
            reasons.append("انتخاب ویژه رایا جور")
        if not reasons:
            reasons.append("پیشنهاد بر اساس دسته‌بندی انتخابی")

        deduped_reasons: list[str] = []
        for reason in reasons:
            if reason not in deduped_reasons:
                deduped_reasons.append(reason)

        candidates.append(
            {
                "product": product,
                "variant": variant,
                "price_toman": price,
                "availability_status": availability,
                "has_stock": has_stock,
                "usage_match": usage_match,
                "match_score": int(round(min(100.0, max(0.0, score)))),
                "match_reasons": deduped_reasons[:4],
            }
        )

    candidates.sort(
        key=lambda item: (
            -item["match_score"],
            not item["has_stock"],
            not item["product"].is_featured,
            -int(item["usage_match"]),
            item["price_toman"],
            item["product"].id,
        )
    )
    requested_limit = int(limit or 4)
    clamped_limit = max(3, min(5, requested_limit))
    return {
        "usage_label": usage_label,
        "min_budget_toman": low,
        "max_budget_toman": high,
        "total_candidates": len(candidates),
        "results": candidates[:clamped_limit],
    }
