"""Schemas for the 3-step buying advisor API."""

from __future__ import annotations

from ninja import Schema
from pydantic import Field

from apps.catalog.schemas import ProductCardSchema, VariantSchema


class UsageOptionSchema(Schema):
    key: str
    label: str
    icon: str = ""


class BudgetPresetSchema(Schema):
    label: str
    min_toman: int = 0
    max_toman: int | None = None


class AdvisorCategoryOptionSchema(Schema):
    id: int
    name: str
    slug: str
    description: str = ""
    icon_name: str = ""
    product_count: int = 0
    budget_presets: list[BudgetPresetSchema] = Field(default_factory=list)


class AdvisorOptionsSchema(Schema):
    categories: list[AdvisorCategoryOptionSchema] = Field(default_factory=list)
    usages: list[UsageOptionSchema] = Field(default_factory=list)


class AdvisorRequestSchema(Schema):
    category_slug: str
    usage_tag: str
    min_budget_toman: int | None = None
    max_budget_toman: int | None = None
    limit: int = 4


class AdvisorMatchSchema(Schema):
    product: ProductCardSchema
    recommended_variant: VariantSchema | None = None
    variant_id: int | None = None
    variant_title: str = ""
    price_toman: int = 0
    availability_status: str = "out_of_stock"
    match_score: int = 0
    match_reasons: list[str] = Field(default_factory=list)


class AdvisorRecommendResponseSchema(Schema):
    category_slug: str
    category_name: str
    usage_tag: str
    usage_label: str
    min_budget_toman: int | None = None
    max_budget_toman: int | None = None
    total_candidates: int = 0
    results: list[AdvisorMatchSchema] = Field(default_factory=list)
