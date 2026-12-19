from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline

from apps.seo_ai.admin_mixins import SEOAIAssistantAdminMixin

from .models import (
    Brand,
    Category,
    Product,
    ProductImage,
    ProductSpecValue,
    ProductVariant,
    SpecAttribute,
    SpecGroup,
)


@admin.register(Category)
class CategoryAdmin(ModelAdmin):
    list_display = ("name", "slug", "parent", "display_order", "is_active")
    list_filter = ("is_active", "parent")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            "اطلاعات اصلی",
            {
                "fields": (
                    "name",
                    "slug",
                    "parent",
                    "description",
                    "icon_name",
                    "display_order",
                    "is_active",
                )
            },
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


@admin.register(Brand)
class BrandAdmin(ModelAdmin):
    list_display = ("name", "slug", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            "اطلاعات اصلی",
            {"fields": ("name", "slug", "logo", "description", "is_active")},
        ),
        ("زمان‌بندی", {"fields": ("created_at", "updated_at")}),
    )


class SpecAttributeInline(TabularInline):
    model = SpecAttribute
    extra = 0
    fields = (
        "name",
        "slug",
        "unit",
        "data_type",
        "is_filterable",
        "is_comparable",
        "is_key_spec",
        "display_order",
    )


@admin.register(SpecGroup)
class SpecGroupAdmin(ModelAdmin):
    list_display = ("name", "category", "display_order")
    list_filter = ("category",)
    search_fields = ("name", "category__name")
    inlines = [SpecAttributeInline]


@admin.register(SpecAttribute)
class SpecAttributeAdmin(ModelAdmin):
    list_display = (
        "name",
        "slug",
        "group",
        "unit",
        "data_type",
        "is_filterable",
        "is_comparable",
        "is_key_spec",
        "display_order",
    )
    list_filter = (
        "group__category",
        "group",
        "data_type",
        "is_filterable",
        "is_comparable",
        "is_key_spec",
    )
    search_fields = ("name", "slug", "group__name")
    prepopulated_fields = {"slug": ("name",)}
    autocomplete_fields = ("group",)


class ProductVariantInline(TabularInline):
    model = ProductVariant
    extra = 0
    fields = (
        "title",
        "sku",
        "price_toman",
        "compare_at_price_toman",
        "stock_quantity",
        "availability_status",
        "is_default",
        "is_active",
    )


class ProductImageInline(TabularInline):
    model = ProductImage
    extra = 0
    fields = ("image", "alt_text", "is_primary", "display_order")


class ProductSpecValueInline(TabularInline):
    model = ProductSpecValue
    extra = 0
    fields = ("attribute", "value_text", "value_number", "value_bool")


@admin.register(Product)
class ProductAdmin(SEOAIAssistantAdminMixin, ModelAdmin):
    seo_ai_content_type = "product"
    seo_ai_primary_field = "description_markdown"
    seo_ai_secondary_field = None
    seo_ai_has_faq = False
    seo_ai_primary_label = "توضیحات محصول (Markdown)"

    list_display = (
        "title",
        "category",
        "brand",
        "min_price_toman",
        "has_stock",
        "is_featured",
        "is_active",
    )
    list_filter = (
        "category",
        "brand",
        "has_stock",
        "is_featured",
        "is_active",
    )
    search_fields = (
        "title",
        "english_title",
        "slug",
        "sku_prefix",
        "category__name",
        "brand__name",
    )
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("min_price_toman", "has_stock", "created_at", "updated_at")
    inlines = [ProductVariantInline, ProductImageInline, ProductSpecValueInline]
    fieldsets = (
        (
            "اطلاعات اصلی",
            {
                "fields": (
                    "title",
                    "english_title",
                    "slug",
                    "category",
                    "brand",
                    "sku_prefix",
                    "is_active",
                    "is_featured",
                )
            },
        ),
        (
            "قیمت و موجودی",
            {
                "fields": ("min_price_toman", "has_stock"),
                "description": "این مقادیر به‌صورت خودکار از واریانت‌های فعال محصول محاسبه می‌شوند.",
            },
        ),
        (
            "توضیحات",
            {"fields": ("short_description", "description_markdown", "usage_tags")},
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
        if obj.brand_id and obj.brand:
            lines.append(f"برند: {obj.brand.name}")
        if obj.english_title:
            lines.append(f"عنوان انگلیسی: {obj.english_title}")
        if obj.short_description:
            lines.append(f"توضیح کوتاه: {obj.short_description}")
        raw_tags = obj.usage_tags
        if isinstance(raw_tags, (list, tuple)):
            tags = [str(tag).strip() for tag in raw_tags if str(tag).strip()]
            if tags:
                lines.append("برچسب‌های کاربری: " + "، ".join(tags))
        spec_values = (
            obj.spec_values.select_related("attribute")
            .filter(attribute__is_key_spec=True)
            .order_by("attribute__display_order", "attribute_id", "id")[:8]
        )
        spec_lines: list[str] = []
        for spec in spec_values:
            if spec.value_bool is not None:
                value = "دارد" if spec.value_bool else "ندارد"
            elif spec.value_number is not None:
                number = float(spec.value_number)
                value = str(int(number)) if number.is_integer() else f"{number:g}"
            else:
                value = (spec.value_text or "").strip()
            if not value:
                continue
            unit = (spec.attribute.unit or "").strip()
            suffix = f" {unit}" if unit else ""
            spec_lines.append(f"- {spec.attribute.name}: {value}{suffix}")
        if spec_lines:
            lines.append("مشخصات کلیدی محصول:")
            lines.extend(spec_lines)
        return "\n".join(lines)


@admin.register(ProductVariant)
class ProductVariantAdmin(ModelAdmin):
    list_display = (
        "title",
        "sku",
        "product",
        "price_toman",
        "stock_quantity",
        "availability_status",
        "is_default",
        "is_active",
    )
    list_filter = (
        "availability_status",
        "is_default",
        "is_active",
        "product__category",
    )
    search_fields = ("title", "sku", "product__title")
    autocomplete_fields = ("product",)
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            "اطلاعات اصلی",
            {
                "fields": (
                    "product",
                    "title",
                    "sku",
                    "attributes_json",
                    "is_default",
                    "is_active",
                )
            },
        ),
        (
            "قیمت و موجودی",
            {
                "fields": (
                    "price_toman",
                    "compare_at_price_toman",
                    "stock_quantity",
                    "availability_status",
                )
            },
        ),
        ("زمان‌بندی", {"fields": ("created_at", "updated_at")}),
    )


@admin.register(ProductImage)
class ProductImageAdmin(ModelAdmin):
    list_display = ("product", "alt_text", "is_primary", "display_order")
    list_filter = ("is_primary",)
    search_fields = ("product__title", "alt_text")
    autocomplete_fields = ("product",)


@admin.register(ProductSpecValue)
class ProductSpecValueAdmin(ModelAdmin):
    list_display = ("product", "attribute", "value_text", "value_number", "value_bool")
    list_filter = ("attribute__group__category", "attribute__group")
    search_fields = ("product__title", "attribute__name", "value_text")
    autocomplete_fields = ("product", "attribute")
