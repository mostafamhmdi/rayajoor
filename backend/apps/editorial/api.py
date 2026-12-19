"""Editorial API: Best-Of landings and blog articles with live pricing."""

from __future__ import annotations

import math

from django.db.models import Count, Prefetch, Q
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError

from apps.catalog.models import ProductVariant
from apps.catalog.schemas import (
    build_product_card,
    build_seo,
    get_primary_image_url,
    product_card_queryset,
)
from apps.core.utils import media_url

from .models import BestOfItem, BestOfLanding, BlogCategory, BlogPost
from .schemas import (
    BestOfItemProductSchema,
    BestOfItemSchema,
    BestOfLandingCardSchema,
    BestOfLandingDetailSchema,
    BlogCategorySchema,
    BlogPostCardSchema,
    BlogPostDetailSchema,
    EditorCategoryBriefSchema,
    PaginatedBlogPostsSchema,
    _string_list,
    author_display,
    build_faq,
)

router = Router(tags=["editorial"])


# ---------------------------------------------------------------------------
# Best-Of
# ---------------------------------------------------------------------------
@router.get("/best-of", response=list[BestOfLandingCardSchema], summary="List Best-Of landings")
def list_best_of(
    request: HttpRequest, category: str | None = None
) -> list[BestOfLandingCardSchema]:
    queryset = (
        BestOfLanding.objects.filter(is_published=True)
        .select_related("category")
        .annotate(item_count=Count("items", distinct=True))
        .order_by("-published_at", "-id")
    )
    category_slug = (category or "").strip()
    if category_slug:
        queryset = queryset.filter(category__slug=category_slug)
    return [
        BestOfLandingCardSchema(
            id=landing.id,
            title=landing.title,
            slug=landing.slug,
            hero_subtitle=landing.hero_subtitle or "",
            cover_image_url=media_url(request, landing.cover_image),
            category_slug=landing.category.slug if landing.category else None,
            category_name=landing.category.name if landing.category else None,
            item_count=landing.item_count,
            published_at=landing.published_at,
            updated_at=landing.updated_at,
        )
        for landing in queryset
    ]


def _resolve_item_variant(item: BestOfItem) -> ProductVariant | None:
    variant = item.variant
    if variant is not None and variant.is_active:
        return variant
    product = item.product
    variants = [v for v in product.variants.all() if v.is_active]
    if not variants:
        return variant
    defaults = [v for v in variants if v.is_default]
    if defaults:
        return min(defaults, key=lambda v: (v.price_toman, v.id))
    in_stock = [
        v
        for v in variants
        if v.availability_status == ProductVariant.AvailabilityStatus.IN_STOCK
        and v.stock_quantity > 0
    ]
    pool = in_stock or variants
    return min(pool, key=lambda v: (v.price_toman, v.id))


def _build_best_of_item(item: BestOfItem, request: HttpRequest) -> BestOfItemSchema:
    product = item.product
    variant = _resolve_item_variant(item)
    if variant is not None:
        price = int(variant.price_toman)
        compare_at = variant.compare_at_price_toman
        availability = variant.availability_status
        has_stock = bool(
            availability == ProductVariant.AvailabilityStatus.IN_STOCK
            and variant.stock_quantity > 0
        )
        variant_id = variant.id
        variant_title = variant.title
    else:
        price = int(product.min_price_toman or 0)
        compare_at = None
        availability = "in_stock" if product.has_stock else "out_of_stock"
        has_stock = bool(product.has_stock)
        variant_id = None
        variant_title = ""

    return BestOfItemSchema(
        rank=item.rank,
        badge_label=item.badge_label or "",
        pros=_string_list(item.pros_json),
        cons=_string_list(item.cons_json),
        editor_verdict=item.editor_verdict or "",
        product=BestOfItemProductSchema(
            id=product.id,
            slug=product.slug,
            title=product.title,
            english_title=product.english_title or "",
            short_description=product.short_description or "",
            brand_name=product.brand.name if product.brand else "",
            brand_slug=product.brand.slug if product.brand else "",
            category_name=product.category.name if product.category else "",
            category_slug=product.category.slug if product.category else "",
            image_url=get_primary_image_url(product, request),
            price_toman=price,
            compare_at_price_toman=compare_at,
            availability_status=availability,
            has_stock=has_stock,
            variant_id=variant_id,
            variant_title=variant_title,
            min_price_toman=int(product.min_price_toman or 0),
            is_featured=bool(product.is_featured),
        ),
    )


@router.get(
    "/best-of/{slug}",
    response=BestOfLandingDetailSchema,
    summary="Best-Of landing detail",
)
def get_best_of(request: HttpRequest, slug: str) -> BestOfLandingDetailSchema:
    items_prefetch = Prefetch(
        "items",
        queryset=BestOfItem.objects.select_related(
            "product", "product__brand", "product__category", "variant"
        )
        .prefetch_related("product__images", "product__variants")
        .order_by("rank", "id"),
    )
    landing = (
        BestOfLanding.objects.filter(is_published=True, slug=slug)
        .select_related("category")
        .prefetch_related(items_prefetch)
        .first()
    )
    if landing is None:
        raise HttpError(404, "صفحه بهترین‌های مورد نظر یافت نشد.")

    ordered_items = sorted(landing.items.all(), key=lambda item: (item.rank, item.id))
    return BestOfLandingDetailSchema(
        id=landing.id,
        title=landing.title,
        slug=landing.slug,
        hero_subtitle=landing.hero_subtitle or "",
        cover_image_url=media_url(request, landing.cover_image),
        category_slug=landing.category.slug if landing.category else None,
        category_name=landing.category.name if landing.category else None,
        intro_markdown=landing.intro_markdown or "",
        buying_guide_markdown=landing.buying_guide_markdown or "",
        faq=build_faq(landing.faq_json),
        seo=build_seo(landing, request),
        items=[_build_best_of_item(item, request) for item in ordered_items],
        published_at=landing.published_at,
        updated_at=landing.updated_at,
    )


# ---------------------------------------------------------------------------
# Blog
# ---------------------------------------------------------------------------
@router.get("/blog/categories", response=list[BlogCategorySchema], summary="Blog categories")
def list_blog_categories(request: HttpRequest) -> list[BlogCategorySchema]:
    categories = (
        BlogCategory.objects.annotate(
            post_count=Count("posts", filter=Q(posts__is_published=True), distinct=True)
        )
        .order_by("name")
    )
    return [
        BlogCategorySchema(
            id=category.id,
            name=category.name,
            slug=category.slug,
            description=category.description or "",
            post_count=category.post_count,
        )
        for category in categories
    ]


def _blog_post_card(post: BlogPost, request: HttpRequest) -> BlogPostCardSchema:
    return BlogPostCardSchema(
        id=post.id,
        title=post.title,
        slug=post.slug,
        excerpt=post.excerpt or "",
        cover_image_url=media_url(request, post.cover_image),
        reading_time_minutes=post.reading_time_minutes,
        category=EditorCategoryBriefSchema(
            id=post.category.id,
            name=post.category.name,
            slug=post.category.slug,
        ),
        author_name=author_display(post.author),
        published_at=post.published_at,
        updated_at=post.updated_at,
    )


@router.get("/blog/posts", response=PaginatedBlogPostsSchema, summary="List blog posts")
def list_blog_posts(
    request: HttpRequest,
    category: str | None = None,
    page: int = 1,
    page_size: int = 9,
) -> PaginatedBlogPostsSchema:
    queryset = (
        BlogPost.objects.filter(is_published=True)
        .select_related("category", "author")
        .order_by("-published_at", "-id")
    )
    category_slug = (category or "").strip()
    if category_slug:
        queryset = queryset.filter(category__slug=category_slug)

    page_number = max(1, int(page or 1))
    size = min(48, max(1, int(page_size or 9)))
    total = queryset.count()
    offset = (page_number - 1) * size
    posts = list(queryset[offset : offset + size])
    total_pages = math.ceil(total / size) if total else 0
    return PaginatedBlogPostsSchema(
        items=[_blog_post_card(post, request) for post in posts],
        total=total,
        page=page_number,
        page_size=size,
        total_pages=total_pages,
    )


@router.get(
    "/blog/posts/{slug}",
    response=BlogPostDetailSchema,
    summary="Blog post detail",
)
def get_blog_post(request: HttpRequest, slug: str) -> BlogPostDetailSchema:
    post = (
        BlogPost.objects.filter(is_published=True, slug=slug)
        .select_related("category", "author")
        .first()
    )
    if post is None:
        raise HttpError(404, "نوشته بلاگ مورد نظر یافت نشد.")

    related_ids = list(post.related_products.values_list("id", flat=True))
    related_products = (
        product_card_queryset()
        .filter(id__in=related_ids, is_active=True)
        .order_by("-is_featured", "-created_at", "-id")
    )
    return BlogPostDetailSchema(
        id=post.id,
        title=post.title,
        slug=post.slug,
        excerpt=post.excerpt or "",
        body_markdown=post.body_markdown or "",
        cover_image_url=media_url(request, post.cover_image),
        reading_time_minutes=post.reading_time_minutes,
        category=EditorCategoryBriefSchema(
            id=post.category.id,
            name=post.category.name,
            slug=post.category.slug,
        ),
        author_name=author_display(post.author),
        faq=build_faq(post.faq_json),
        seo=build_seo(post, request),
        related_products=[
            build_product_card(product, request) for product in related_products
        ],
        published_at=post.published_at,
        updated_at=post.updated_at,
    )
