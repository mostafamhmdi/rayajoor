from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline

from .models import BestOfItem, BestOfLanding, BlogCategory, BlogPost


class BestOfItemInline(TabularInline):
    model = BestOfItem
    extra = 0
    fields = (
        "rank",
        "product",
        "variant",
        "badge_label",
        "pros_json",
        "cons_json",
        "editor_verdict",
    )


@admin.register(BestOfLanding)
class BestOfLandingAdmin(ModelAdmin):
    list_display = ("title", "slug", "category", "is_published", "published_at")
    list_filter = ("is_published", "category")
    search_fields = ("title", "slug", "hero_subtitle")
    prepopulated_fields = {"slug": ("title",)}
    autocomplete_fields = ("category",)
    inlines = [BestOfItemInline]
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            "اطلاعات اصلی",
            {
                "fields": (
                    "title",
                    "slug",
                    "category",
                    "hero_subtitle",
                    "cover_image",
                    "is_published",
                    "published_at",
                )
            },
        ),
        (
            "محتوای صفحه",
            {"fields": ("intro_markdown", "buying_guide_markdown", "faq_json")},
        ),
        (
            "سئو",
            {
                "fields": (
                    "meta_title",
                    "meta_description",
                    "canonical_url",
                    "og_image",
                    "noindex",
                )
            },
        ),
        ("زمان‌بندی", {"fields": ("created_at", "updated_at")}),
    )


@admin.register(BestOfItem)
class BestOfItemAdmin(ModelAdmin):
    list_display = ("landing", "product", "variant", "rank", "badge_label")
    list_filter = ("landing",)
    search_fields = ("landing__title", "product__title", "badge_label")
    autocomplete_fields = ("landing", "product", "variant")


@admin.register(BlogCategory)
class BlogCategoryAdmin(ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        ("اطلاعات اصلی", {"fields": ("name", "slug", "description")}),
        (
            "سئو",
            {
                "fields": (
                    "meta_title",
                    "meta_description",
                    "canonical_url",
                    "og_image",
                    "noindex",
                )
            },
        ),
        ("زمان‌بندی", {"fields": ("created_at", "updated_at")}),
    )


@admin.register(BlogPost)
class BlogPostAdmin(ModelAdmin):
    list_display = (
        "title",
        "category",
        "author",
        "reading_time_minutes",
        "is_published",
        "published_at",
    )
    list_filter = ("is_published", "category", "author")
    search_fields = ("title", "slug", "excerpt")
    prepopulated_fields = {"slug": ("title",)}
    autocomplete_fields = ("category", "author", "related_products")
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            "اطلاعات اصلی",
            {
                "fields": (
                    "title",
                    "slug",
                    "category",
                    "author",
                    "cover_image",
                    "excerpt",
                    "reading_time_minutes",
                    "is_published",
                    "published_at",
                )
            },
        ),
        ("محتوا", {"fields": ("body_markdown", "related_products", "faq_json")}),
        (
            "سئو",
            {
                "fields": (
                    "meta_title",
                    "meta_description",
                    "canonical_url",
                    "og_image",
                    "noindex",
                )
            },
        ),
        ("زمان‌بندی", {"fields": ("created_at", "updated_at")}),
    )
