"""Schemas for the editorial (Best-Of & blog) API."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from ninja import Schema
from pydantic import Field

from apps.catalog.schemas import ProductCardSchema, SEOSchema


class FAQItemSchema(Schema):
    question: str
    answer: str


def build_faq(values: Any) -> list[FAQItemSchema]:
    items: list[FAQItemSchema] = []
    if not isinstance(values, list):
        return items
    for entry in values:
        if not isinstance(entry, dict):
            continue
        question = str(entry.get("question", "")).strip()
        answer = str(entry.get("answer", "")).strip()
        if question and answer:
            items.append(FAQItemSchema(question=question, answer=answer))
    return items


class EditorCategoryBriefSchema(Schema):
    id: int
    name: str
    slug: str


class BestOfLandingCardSchema(Schema):
    id: int
    title: str
    slug: str
    hero_subtitle: str = ""
    cover_image_url: str | None = None
    category_slug: str | None = None
    category_name: str | None = None
    item_count: int = 0
    published_at: datetime | None = None
    updated_at: datetime | None = None


class BestOfItemProductSchema(Schema):
    id: int
    slug: str
    title: str
    english_title: str = ""
    short_description: str = ""
    brand_name: str = ""
    brand_slug: str = ""
    category_name: str = ""
    category_slug: str = ""
    image_url: str | None = None
    price_toman: int = 0
    compare_at_price_toman: int | None = None
    availability_status: str = "out_of_stock"
    has_stock: bool = False
    variant_id: int | None = None
    variant_title: str = ""
    min_price_toman: int = 0
    is_featured: bool = False


class BestOfItemSchema(Schema):
    rank: int
    badge_label: str = ""
    pros: list[str] = Field(default_factory=list)
    cons: list[str] = Field(default_factory=list)
    editor_verdict: str = ""
    product: BestOfItemProductSchema


class BestOfLandingDetailSchema(Schema):
    id: int
    title: str
    slug: str
    hero_subtitle: str = ""
    cover_image_url: str | None = None
    category_slug: str | None = None
    category_name: str | None = None
    intro_markdown: str = ""
    buying_guide_markdown: str = ""
    faq: list[FAQItemSchema] = Field(default_factory=list)
    seo: SEOSchema
    items: list[BestOfItemSchema] = Field(default_factory=list)
    published_at: datetime | None = None
    updated_at: datetime | None = None


class BlogCategorySchema(Schema):
    id: int
    name: str
    slug: str
    description: str = ""
    post_count: int = 0


class BlogPostCardSchema(Schema):
    id: int
    title: str
    slug: str
    excerpt: str = ""
    cover_image_url: str | None = None
    reading_time_minutes: int = 5
    category: EditorCategoryBriefSchema
    author_name: str | None = None
    published_at: datetime | None = None
    updated_at: datetime | None = None


class PaginatedBlogPostsSchema(Schema):
    items: list[BlogPostCardSchema] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 9
    total_pages: int = 0


class BlogPostDetailSchema(Schema):
    id: int
    title: str
    slug: str
    excerpt: str = ""
    body_markdown: str = ""
    cover_image_url: str | None = None
    reading_time_minutes: int = 5
    category: EditorCategoryBriefSchema
    author_name: str | None = None
    faq: list[FAQItemSchema] = Field(default_factory=list)
    seo: SEOSchema
    related_products: list[ProductCardSchema] = Field(default_factory=list)
    published_at: datetime | None = None
    updated_at: datetime | None = None


def author_display(author: Any) -> str | None:
    if author is None:
        return None
    full_name = ""
    if hasattr(author, "get_full_name"):
        full_name = (author.get_full_name() or "").strip()
    if full_name:
        return full_name
    username = getattr(author, "username", "") or ""
    return username or None


def _string_list(values: Any) -> list[str]:
    if not isinstance(values, list):
        return []
    return [str(item).strip() for item in values if str(item).strip()]
