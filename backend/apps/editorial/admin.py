from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline

from apps.seo_ai.admin_mixins import SEOAIAssistantAdminMixin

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
class BestOfLandingAdmin(SEOAIAssistantAdminMixin, ModelAdmin):
    seo_ai_content_type = "best_of"
    seo_ai_primary_field = "intro_markdown"
    seo_ai_secondary_field = "buying_guide_markdown"
    seo_ai_has_faq = True
    seo_ai_primary_label = "مقدمه صفحه (Markdown)"
    seo_ai_secondary_label = "راهنمای خرید (Markdown)"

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

    def get_seo_ai_extra_context(self, request, obj) -> str:
        lines: list[str] = []
        if obj.category_id and obj.category:
            lines.append(f"دسته‌بندی: {obj.category.name}")
        if obj.hero_subtitle:
            lines.append(f"زیرعنوان هیرو: {obj.hero_subtitle}")
        items = obj.items.select_related("product").order_by("rank", "id")
        product_lines: list[str] = []
        for item in items:
            title = (item.product.title or "").strip()
            if not title:
                continue
            badge = (item.badge_label or "").strip()
            suffix = f" ({badge})" if badge else ""
            product_lines.append(f"رتبه {item.rank}: {title}{suffix}")
        if product_lines:
            lines.append("محصولات رتبه‌بندی‌شده در این صفحه:")
            lines.extend(product_lines)
        return "\n".join(lines)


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
class BlogPostAdmin(SEOAIAssistantAdminMixin, ModelAdmin):
    seo_ai_content_type = "blog"
    seo_ai_primary_field = "body_markdown"
    seo_ai_secondary_field = None
    seo_ai_has_faq = True
    seo_ai_primary_label = "متن کامل مقاله (Markdown)"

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

    def get_seo_ai_extra_context(self, request, obj) -> str:
        lines: list[str] = []
        if obj.category_id and obj.category:
            lines.append(f"دسته‌بندی بلاگ: {obj.category.name}")
        if obj.excerpt:
            lines.append(f"خلاصه مقاله: {obj.excerpt}")
        titles = [
            str(title).strip()
            for title in obj.related_products.values_list("title", flat=True)
            if str(title).strip()
        ]
        if titles:
            lines.append("محصولات مرتبط انتخاب‌شده:")
            lines.extend(f"- {title}" for title in titles)
        return "\n".join(lines)
